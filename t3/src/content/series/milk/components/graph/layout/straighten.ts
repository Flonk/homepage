import { ROW_GAP, CORNER, type Node } from '../client/base';
import type { Box } from './types';
import type { PlacementInputs } from './place';
import { pillBox, moved, gap } from './util';
import { arrowFootprint } from './arrowFootprint';
import { nestedBend } from './gaps';

type Footprint = Box & { arrowIn?: true };

export const strandStraightener = ({ tree, sizes, labels, gaps, strands, contents, rulers, panels }: PlacementInputs, comeInBy: Map<Node, number>) => {
	const { root, nodes, parent, childrenOf } = tree;
	const { hungUnderRuler, panelContents, panelContaining, rulerAbove, busUnder, busAbove } = contents;
	const { trunkHalfWidth, rightEdge, trunkX } = gaps;
	const { lineWidth } = sizes;
	const { strandYs, strandSides, jogTooShort, jogNegligible } = strands;
	const footprintOfArrow = arrowFootprint(sizes, labels, gaps, comeInBy);

	const withAllUnder = (n: Node): Node[] => [
		n,
		...[...childrenOf(n), ...(hungUnderRuler.get(n) ?? []), ...(panelContents.get(n) ?? []), ...(busUnder.get(n) ?? [])].flatMap(withAllUnder),
	];
	const footprint = (n: Node, withTrunk = true): Footprint[] => {
		const boxes: Footprint[] = [moved(pillBox(n), n.y)];
		if (panelContaining(n)) return boxes;
		if (panelContents.has(n)) boxes.push(moved(panels.panelBoxRelative(n), n.y));
		const p = parent.get(n);
		const r = rulerAbove(n);
		if (busAbove(n)) boxes.push({ x0: n.x - lineWidth(n), x1: n.x + lineWidth(n), y0: n.y - n.h / 2 - 2 * lineWidth(n), y1: n.y - n.h / 2 });
		else if (r) {
			const t = rulers.rulerTickX(r, n.at!);
			boxes.push({ x0: Math.min(t, n.x) - 3, x1: Math.max(t, n.x) + 3, y0: r.y + rulers.rulerBottom(r), y1: r.y + rulers.listTopY.get(n)! });
		} else if (p) {
			const label = n.step ? labels.stepLabelFont(n) * 1.3 + labels.extraLabelHeight(n) + labels.labelClearance(n) : 0;
			boxes.push(...footprintOfArrow(n, trunkX(p) - trunkHalfWidth(p), label).map((b) => ({ ...moved(b, n.y), arrowIn: true as const })));
		}
		const kids = childrenOf(n);
		if (kids.length && withTrunk) {
			const ys = kids.map((k) => k.y);
			const t = trunkX(n);
			const margin = 2 * trunkHalfWidth(n);
			boxes.push({ x0: rightEdge(n), x1: t + trunkHalfWidth(n), y0: n.y - trunkHalfWidth(n), y1: n.y + trunkHalfWidth(n), margin });
			boxes.push({ x0: t - trunkHalfWidth(n), x1: t + trunkHalfWidth(n), y0: Math.min(...ys), y1: Math.max(...ys), margin });
		}
		return boxes;
	};
	const keptWith = new Map<Node, Footprint[]>();
	const keptWithout = new Map<Node, Footprint[]>();
	const footprintKept = (n: Node, withTrunk: boolean) => {
		const kept = withTrunk ? keptWith : keptWithout;
		let f = kept.get(n);
		if (!f) kept.set(n, (f = footprint(n, withTrunk)));
		return f;
	};
	const forget = (n: Node) => {
		for (const m of [n, parent.get(n), ...(hungUnderRuler.get(n) ?? [])])
			if (m) {
				keptWith.delete(m);
				keptWithout.delete(m);
			}
	};
	const moveBy = (moving: Node[], by: number) => {
		for (const n of moving) {
			n.y += by;
			forget(n);
		}
	};
	const clash = (a: Box, b: Box) =>
		a.x0 < b.x1 + gap(a, b, 0) && b.x0 < a.x1 + gap(a, b, 0) && a.y0 < b.y1 + gap(a, b, ROW_GAP) && b.y0 < a.y1 + gap(a, b, ROW_GAP);
	const overlaps = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
	const within = (boxes: Box[], near: Box[], room: (b: Box) => number) => {
		const x0 = Math.min(...near.map((b) => b.x0));
		const x1 = Math.max(...near.map((b) => b.x1));
		const y0 = Math.min(...near.map((b) => b.y0));
		const y1 = Math.max(...near.map((b) => b.y1));
		return boxes.filter((b) => {
			const m = room(b);
			return b.x0 < x1 + m && x0 < b.x1 + m && b.y0 < y1 + m && y0 < b.y1 + m;
		});
	};
	const tryMove = (moving: Node[], by: number) => {
		const p = parent.get(moving[0]);
		const isMoving = new Set(moving);
		const all = nodes.filter((n) => !isMoving.has(n)).flatMap((n) => footprintKept(n, n !== p).filter((b) => !(b.arrowIn && isMoving.has(parent.get(n)!))));
		const before = moving.flatMap((n) => footprint(n));
		moveBy(moving, by);
		const after = moving.flatMap((n) => footprint(n));
		const pills = moving.map((n) => moved(pillBox(n), n.y));
		const widest = Math.max(ROW_GAP, ...after.map((b) => b.margin ?? 0));
		const rest = within(all, after, (b) => Math.max(widest, b.margin ?? 0));
		const others = within(
			nodes.filter((n) => !isMoving.has(n)).map((n) => moved(pillBox(n), n.y)),
			pills,
			() => 0,
		);
		const ontoPill = pills.some((a) => others.some((b) => overlaps(a, b)));
		if (!ontoPill && !after.some((a, i) => rest.some((b) => clash(a, b) && !clash(before[i], b)))) return true;
		moveBy(moving, -by);
		return false;
	};
	const squared = new Set<Node>();
	const squareUnder = (p: Node) => {
		if (!squared.has(p)) {
			const thickest = [...strandYs(p)]
				.map(([k, y]) => ({ k, by: k.y - y }))
				.filter(({ k, by }) => jogTooShort(k, by))
				.sort((a, b) => lineWidth(b.k) - lineWidth(a.k) || Math.abs(a.by) - Math.abs(b.by))[0];
			if (thickest && tryMove([p], thickest.by)) squared.add(thickest.k);
		}
		const { slots, up, down } = strandSides(p);
		for (const [side, away] of [
			[up, -1],
			[down, 1],
		] as const) {
			let inner = CORNER;
			let before = 0;
			let turned = false;
			for (const k of side) {
				const y = slots.get(k)!;
				const bend = nestedBend(inner, before, lineWidth(k));
				const hugJog = bend + CORNER + lineWidth(k) / 2;
				if (!squared.has(k) && turned && Math.abs(k.y - y) < hugJog) {
					if (tryMove(withAllUnder(k), y + away * hugJog - k.y)) squared.add(k);
				} else if (!squared.has(k) && jogTooShort(k, k.y - y)) {
					if (tryMove(withAllUnder(k), y - k.y)) squared.add(k);
					else if (k.hub && jogNegligible(k, k.y - y)) {
						k.y = y;
						forget(k);
						squared.add(k);
					}
				}
				if (!jogNegligible(k, k.y - y)) {
					turned = true;
					inner = bend;
					before = lineWidth(k);
				}
			}
		}
		for (const k of childrenOf(p)) squareUnder(k);
	};
	return {
		withAllUnder,
		footprint,
		squareAll: () => {
			squared.clear();
			keptWith.clear();
			keptWithout.clear();
			squareUnder(root);
		},
	};
};
