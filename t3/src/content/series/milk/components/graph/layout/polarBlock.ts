import { CORNER, headWidth, type Node } from '../client/base';
import type { ArrowRoute, Box, Point } from './types';
import { offsetRoute } from './arrowShape';
import { union, boxAround, moveBox } from './polarGeom';

export type Part = { box: Box; anchor?: number };
export type Block = { parts: Part[]; box: Box; entry: number; leg: number; edge: number; at: Map<Node, Point>; routes: Map<Node, ArrowRoute> };
export type Leg = { entry: number; leg: number; edge: number };

interface BlockInputs {
	lanesOf(n: Node): Node[];
	atomParts(n: Node): Part[];
	legOf(n: Node): Leg;
	attached(n: Node): boolean;
	trunkAt?(n: Node, wide: number): number | undefined;
	lineWidth(n: Node): number;
	gap: number;
	aspect: number;
	keep?: boolean;
}

export const leave = (pts: Point[], bends: number[], E: Point, edge: Point, dx: number, rule: 'x' | 'y', lead: number, lw: number, from: number): ArrowRoute => {
	const [ex, ey] = E;
	const k = rule === 'y' ? 1 : 0;
	const want = rule === 'y' ? ey : ex - dx * lead;
	let cut = -1;
	let P: Point = pts.at(-1)!;
	for (let i = from; i < pts.length - 1; i++) {
		const [p, q] = [pts[i], pts[i + 1]];
		if ((p[k] - want) * (q[k] - want) <= 0 && p[k] !== q[k]) {
			const f = (want - p[k]) / (q[k] - p[k]);
			P = [p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1])];
			cut = i;
			break;
		}
	}
	if (cut < 0) cut = pts.length - 1;
	const bend = CORNER + lw;
	const tail: Point[] = rule === 'y' ? [P, edge] : [P, [P[0], ey], edge];
	return { points: [...pts.slice(0, cut + 1), ...tail], bends: [...bends.slice(0, cut + 1), ...tail.map((_, i) => (i === tail.length - 1 ? 0 : bend))] };
};

export const blockBuilder = ({ lanesOf, atomParts, legOf, attached, trunkAt, lineWidth, gap: G, aspect, keep }: BlockInputs) => {
	const memo = new Map<Node, Block>();
	const lead = (n: Node) => lineWidth(n) + 2 * CORNER + 4;
	const shifted = (ps: Part[], x: number, y: number): Part[] => ps.map((p) => ({ box: moveBox(p.box, x, y), ...(p.anchor !== undefined && { anchor: p.anchor + x }) }));

	const build = (v: Node): Block => {
		const done = memo.get(v);
		if (done) return done;
		const own = atomParts(v);
		const e = legOf(v);
		const ks = lanesOf(v);
		const lw0 = lineWidth(v);
		const ownBox = union([...own.map((p) => p.box), boxAround([[e.entry, e.leg]], lw0)]);
		if (!ks.length) {
			const b: Block = { parts: own, box: ownBox, ...e, at: new Map([[v, [0, 0]]]), routes: new Map() };
			memo.set(v, b);
			return b;
		}
		const kids = ks.map((k) => ({ k, b: build(k) }));
		if (!keep) kids.sort((p, q) => q.b.box.y1 - q.b.box.y0 - (p.b.box.y1 - p.b.box.y0));
		const wt = kids.reduce((t, { k }) => t + lineWidth(k), 0);
		const side = attached(v);
		const tcx = side ? ownBox.x1 + G + wt / 2 : (trunkAt?.(v, wt) ?? -v.w / 2 + CORNER + wt / 2);
		const x0 = tcx + wt / 2 + G;
		const y0 = (side ? v.h / 2 : ownBox.y1) + G;
		const wide = (q: (typeof kids)[number]) => lead(q.k) + q.b.box.x1 - q.b.box.x0 + G;

		const lay = (limit: number) => {
			const rows: (typeof kids)[] = [];
			let row: typeof kids = [];
			let used = 0;
			for (const q of kids) {
				if (row.length && used + wide(q) > limit) {
					rows.push(row);
					row = [];
					used = 0;
				}
				row.push(q);
				used += wide(q);
			}
			rows.push(row);
			let y = y0;
			let right = x0;
			const placed = rows.map((r) => {
				const rw = r.reduce((t, { k }) => t + lineWidth(k), 0);
				const top = y + rw + G / 2;
				let x = x0;
				let bottom = top;
				const spots = r.map((q) => {
					const X = x + lead(q.k) - q.b.box.x0;
					const Y = top - q.b.box.y0;
					x += wide(q);
					bottom = Math.max(bottom, Y + q.b.box.y1);
					return { ...q, X, Y };
				});
				right = Math.max(right, x);
				const out = { ry: y + rw / 2, rw, spots };
				y = bottom + G / 2;
				return out;
			});
			return { placed, w: right - Math.min(ownBox.x0, tcx - wt / 2), h: y - ownBox.y0 };
		};
		const most = kids.reduce((t, q) => t + wide(q), 0);
		const least = Math.max(...kids.map(wide));
		let best: ReturnType<typeof lay> | null = null;
		let score = Infinity;
		for (let i = 0; i <= 12; i++) {
			const got = lay(least + ((most - least) * i) / 12);
			const r = got.w / got.h;
			const sc = got.w * got.h * (1 + 0.5 * Math.abs(Math.log(r / aspect)));
			if (sc < score) [best, score] = [got, sc];
		}

		const parts: Part[] = [...own];
		const at = new Map<Node, Point>([[v, [0, 0]]]);
		const routes = new Map<Node, ArrowRoute>();
		for (const { spots } of best!.placed)
			for (const { b, X, Y } of spots) {
				parts.push(...shifted(b.parts, X, Y));
				for (const [n, [x, y]] of b.at) at.set(n, [x + X, y + Y]);
				for (const [n, r] of b.routes) routes.set(n, { points: r.points.map(([x, y]) => [x + X, y + Y]), bends: r.bends });
			}
		let by = -wt / 2;
		const start: Point[] = side ? [[v.w / 2 - 1, 0]] : [];
		for (const { ry, rw, spots } of best!.placed) {
			const og = by + rw / 2;
			const xEnd = Math.max(...spots.map((q) => q.X + q.b.entry)) + 200;
			const centre: ArrowRoute = {
				points: [...start, [tcx - og, 0], [tcx - og, ry], [xEnd, ry]],
				bends: [...start.map(() => 0), side ? CORNER + wt / 2 : 0, CORNER + rw / 2, 0],
			};
			let o = rw / 2;
			for (const { k, b, X, Y } of spots) {
				const lw = lineWidth(k);
				o -= lw / 2;
				const r = offsetRoute(centre, o);
				const route = leave(r.points, r.bends, [X + b.entry, Y + b.leg], [X + b.edge, Y + b.leg], 1, 'x', lead(k), lw, side ? 2 : 1);
				routes.set(k, route);
				parts.push({ box: boxAround(route.points, lw + headWidth(lw)) });
				o -= lw / 2;
			}
			by += rw;
		}
		const block: Block = { parts, box: union([ownBox, ...parts.map((p) => p.box)]), ...e, at, routes };
		memo.set(v, block);
		return block;
	};
	return build;
};
