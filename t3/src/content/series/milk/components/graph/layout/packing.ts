import { PACKING, APART, ROW_GAP, CORNER, type Node } from '../client/base';
import type { Box } from './types';
import type { PlacementInputs } from './place';
import { pillBox, moved, gap } from './util';
import { arrowFootprint } from './arrowFootprint';
import { busGeometry, clearBelowBus, labelRoom } from './bus';

const STRAIGHT_OUT = 'homogenised';

export const branchPacker = (
	{ tree, sizes, labels, gaps, contents, rulers, panels }: PlacementInputs,
	comeInBy: Map<Node, number>,
) => {
	const { root, parent, childrenOf } = tree;
	const { hungUnderRuler, panelContents, busUnder, busAbove } = contents;
	const { pillToTrunk, trunkHalfWidth, trunkToChild, rightEdge, trunkX } = gaps;
	const { rulerBottom, rulerTickX, hungY, listTopY, hangUnder } = rulers;

	const reach = (n: Node): number => Math.max(n.x + n.w / 2, ...[...childrenOf(n), ...(busUnder.get(n) ?? [])].map(reach));
	const labelHeight = labelRoom(labels);
	const busOf = (n: Node) => busGeometry(n, busUnder.get(n)!, sizes.lineWidth, labelHeight, gaps.straightRun(n));
	const placeAcross = (n: Node) => {
		if (hungUnderRuler.has(n)) hangUnder(n);
		for (const k of panelContents.get(n) ?? []) k.x = n.x - n.w / 2 + panels.panels.get(n)!.at.get(k)!.x;
		for (const k of childrenOf(n)) {
			k.x = rightEdge(n) + pillToTrunk(n) + 2 * trunkHalfWidth(n) + trunkToChild(k) + k.w / 2 - (comeInBy.get(k) ?? 0);
			placeAcross(k);
		}
		if (!busUnder.has(n)) return;
		const bus = busOf(n);
		for (const row of bus.rows) {
			let left = bus.x + bus.width / 2 + CORNER + APART;
			for (const k of row) {
				k.x = left + k.w / 2;
				placeAcross(k);
				left = reach(k) + APART;
			}
		}
	};
	const packingTrunkX = (p: Node) => (p === root ? 0 : trunkX(p));
	const footprintOfArrow = arrowFootprint(sizes, labels, gaps, comeInBy);
	const arrowInBoxes = (n: Node) =>
		footprintOfArrow(n, packingTrunkX(parent.get(n)!), n.step ? labels.stepLabelFont(n) * 1.7 + labels.extraLabelHeight(n) + labels.labelClearance(n) : 0);
	const rulerListBoxes = (r: Node): Box[] =>
		hungUnderRuler.get(r)!.flatMap((k) => {
			const y = hungY.get(k)!;
			const t = rulerTickX(r, k.at!);
			return [
				{ x0: k.x - k.w / 2, x1: k.x + k.w / 2, y0: y - k.h / 2, y1: y + k.h / 2 },
				{ x0: Math.min(t, k.x) - 3, x1: Math.max(t, k.x) + 3, y0: rulerBottom(r), y1: listTopY.get(k)! },
			];
		});
	const clearance = (above: Box[], next: Box[], snug: boolean) => {
		let dy = -Infinity;
		let lowest = -Infinity;
		for (const b of next)
			for (const a of above)
				if (b.x0 < a.x1 + gap(a, b, APART / 2) && a.x0 < b.x1 + gap(a, b, APART / 2)) {
					dy = Math.max(dy, a.y1 + gap(a, b, a.own && b.own ? ROW_GAP : APART) - b.y0);
					lowest = Math.max(lowest, a.y1);
				}
		if (snug || dy === -Infinity) return dy;
		const below = lowest + ROW_GAP - Math.min(...next.map((b) => b.y0));
		return dy + (1 - PACKING) * Math.max(0, below - dy);
	};
	const relativeY = new Map<Node, number>();
	const branchOutline = (n: Node): Box[] => {
		const own = [pillBox(n), ...(n === root || !parent.has(n) || busAbove(n) ? [] : arrowInBoxes(n))].map((b) => ({ ...b, own: true }));
		const kids = childrenOf(n);
		if (hungUnderRuler.has(n)) own.push(...rulerListBoxes(n).map((b) => ({ ...b, own: false })));
		if (panelContents.has(n)) own.push({ ...panels.panelBoxRelative(n), own: true });
		if (!kids.length) return [...own, ...busBoxes(n, Math.max(...own.map((b) => b.y1)))];
		const { at, packed, mid } = stack(kids);
		for (const k of kids) relativeY.set(k, at.get(k)! - mid);
		const t = packingTrunkX(n);
		const trunk: Box = {
			x0: t - trunkHalfWidth(n) - 1,
			x1: t + trunkHalfWidth(n) + 1,
			y0: at.get(kids[0])! - mid,
			y1: at.get(kids.at(-1)!)! - mid,
			margin: 2 * trunkHalfWidth(n),
		};
		const all = [...own, { ...trunk, own: false }, ...packed.map((b) => ({ ...moved(b, -mid), own: false }))];
		return [...all, ...busBoxes(n, Math.max(...all.map((b) => b.y1)))];
	};
	const busBoxes = (n: Node, lowest: number): Box[] => {
		if (!busUnder.has(n)) return [];
		const bus = busOf(n);
		const out = trunkHalfWidth(n);
		const boxes: Box[] = [{ x0: n.x + n.w / 2, x1: bus.x + bus.width / 2, y0: out - bus.width / 2, y1: out + bus.width / 2 }];
		let above = lowest;
		for (const row of bus.rows) {
			const top = above + APART;
			const branches = row.map(branchOutline);
			const rise = Math.max(0, ...row.map((k, i) => -k.h / 2 - Math.min(...branches[i].filter((b) => !b.own).map((b) => b.y0))));
			const extra = Math.max(0, APART + rise - bus.drop(row));
			for (const k of row) clearBelowBus.set(k, extra);
			const rowTop = top + bus.widthOf(row) + bus.drop(row) + extra;
			boxes.push({ x0: bus.x - bus.width / 2, x1: bus.x + bus.width / 2, y0: out, y1: top + bus.widthOf(row) });
			boxes.push({ x0: bus.x - bus.width / 2, x1: row.at(-1)!.x, y0: top, y1: top + bus.widthOf(row) });
			for (const [i, k] of row.entries()) {
				relativeY.set(k, rowTop + k.h / 2);
				const branch = branches[i].map((b) => moved(b, rowTop + k.h / 2));
				boxes.push({ x0: k.x - sizes.lineWidth(k), x1: k.x + sizes.lineWidth(k) + (labels.stepLabelWidth.get(k) ?? 0) + APART, y0: top, y1: rowTop }, ...branch);
				above = Math.max(above, ...branch.map((b) => b.y1));
			}
		}
		return boxes.map((b) => ({ ...b, own: false }));
	};
	const stack = (kids: Node[], outlineOf: (k: Node) => Box[] = branchOutline) => {
		let packed: Box[] = [];
		const at = new Map<Node, number>();
		let last = 0;
		for (const k of kids) {
			const branch = outlineOf(k);
			const dy = packed.length ? Math.max(clearance(packed, branch, !!k.example), last) : 0;
			last = dy;
			at.set(k, dy);
			packed = packed.concat(branch.map((b) => moved(b, dy)));
		}
		const mid = kids.length ? (at.get(kids[0])! + at.get(kids.at(-1)!)!) / 2 : 0;
		return { at, packed, mid };
	};
	const packAround = (tops: Node[], straight: Node) => {
		const outlines = new Map(tops.map((k) => [k, branchOutline(k)]));
		const others = tops.filter((k) => k !== straight);
		let best: { order: Node[]; at: Map<Node, number>; off: number } | undefined;
		for (let i = 0; i <= others.length; i++) {
			const order = [...others.slice(0, i), straight, ...others.slice(i)];
			const { at, packed } = stack(order, (k) => outlines.get(k)!);
			const y = at.get(straight)!;
			const off = Math.abs(y - Math.min(...packed.map((b) => b.y0)) - (Math.max(...packed.map((b) => b.y1)) - y));
			if (!best || off < best.off) best = { order, at, off };
		}
		tops.splice(0, tops.length, ...best!.order);
		for (const k of tops) placeDown(k, best!.at.get(k)! - best!.at.get(straight)!);
	};
	const placeDown = (n: Node, y: number) => {
		n.y = y;
		for (const k of [...childrenOf(n), ...(busUnder.get(n) ?? [])]) placeDown(k, y + relativeY.get(k)!);
		for (const k of hungUnderRuler.get(n) ?? []) k.y = y + hungY.get(k)!;
		for (const k of panelContents.get(n) ?? []) k.y = y + n.h / 2 + panels.panels.get(n)!.at.get(k)!.y;
	};
	const packAll = () => {
		const tops = childrenOf(root);
		const straight = tops.find((k) => k.id === STRAIGHT_OUT);
		if (straight) return packAround(tops, straight);
		const { at, mid } = stack(tops);
		for (const k of tops) placeDown(k, at.get(k)! - mid);
	};
	return { placeAcross, packAll };
};
