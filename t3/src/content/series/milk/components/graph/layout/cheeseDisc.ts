import { ROOT, CORNER, NODE_H, MILK, sizeOf, headWidth, headLength, type Graph, type Node, type Arrow } from '../client/base';
import type { Box, Point, ArrowRoute, GraphLayout, CardChainPlacement, Hero } from './types';
import { lay, assemble } from './pipeline';
import { arrowOutlinePath, centreLinePath } from './arrowShape';
import { blockBuilder, type Block } from './polarBlock';
import { union, boxAround, moveBox, near, far, holds, above, below } from './polarGeom';
import { cheeseTree, DISC, FAMILY_IDS } from './cheeseTree';
import { LABEL_LEADING } from './stepLabels';
import { toolbarHeight, toolbarOverhang, toolbarOf } from '../toolbar';

const G = 16;
const ASPECTS = [0.25, 0.45, 0.7, 1, 1.5, 2.3, 3.5];
const SWEEP = 24;
const STEP = 12;
const ARC_STEP = 0.05;

export type Port = { at: Point; dir: Point; width: number };
export type DiscPart = { top: Node; kept: Set<Node>; arrows: Arrow[]; box: Box; port: Port; facing: number; at(dx: number, dy: number, from?: Point | ArrowRoute): GraphLayout };
type Placed = { b: Block; sx: number; sy: number; T: Point; far: number; box: Box; parts: Box[]; lane: [Point, Point] };

const angleDiff = (a: number, b: number) => {
	const d = a - b;
	return d - 2 * Math.PI * Math.round(d / (2 * Math.PI));
};
const daysOf = (n: Node) => (n.axes?.days ? (n.axes.days[0] + n.axes.days[1]) / 2 : Infinity);
const slab = (b: Box, [px, py]: Point, [dx, dy]: Point): [number, number] | null => {
	let lo = -Infinity;
	let hi = Infinity;
	for (const [p, d, a0, a1] of [
		[px, dx, b.x0, b.x1],
		[py, dy, b.y0, b.y1],
	]) {
		if (Math.abs(d) < 1e-9) {
			if (p < a0 || p > a1) return null;
			continue;
		}
		const [t0, t1] = [(a0 - p) / d, (a1 - p) / d];
		lo = Math.max(lo, Math.min(t0, t1));
		hi = Math.min(hi, Math.max(t0, t1));
	}
	return lo <= hi ? [lo, hi] : null;
};
const edge = (n: Node, [ux, uy]: Point) => Math.min(n.w / 2 / Math.max(Math.abs(ux), 1e-9), n.h / 2 / Math.max(Math.abs(uy), 1e-9));
const isPoint = (f: Point | ArrowRoute): f is Point => Array.isArray(f);
const unit = (x: number, y: number): Point => {
	const l = Math.hypot(x, y) || 1;
	return [x / l, y / l];
};
const flip = (b: Box, sx: number, sy: number): Box => ({
	x0: Math.min(sx * b.x0, sx * b.x1),
	x1: Math.max(sx * b.x0, sx * b.x1),
	y0: Math.min(sy * b.y0, sy * b.y1),
	y1: Math.max(sy * b.y0, sy * b.y1),
});
const segHits = ([ax, ay]: Point, [bx, by]: Point, b: Box, pad: number) => {
	const s = slab({ x0: b.x0 - pad, x1: b.x1 + pad, y0: b.y0 - pad, y1: b.y1 + pad }, [ax, ay], [bx - ax, by - ay]);
	return !!s && s[1] >= 0 && s[0] <= 1;
};

export const layCheeseDisc = (data: Graph, tag: string, inward?: boolean, facing = -Math.PI / 2): DiscPart | null => {
	const F: Point = [Math.cos(facing), Math.sin(facing)];
	const byId = new Map(data.nodes.map((n) => [n.id, n]));
	const up = new Map(data.links.map((l) => [l.target, l.source]));
	const down = new Map<string, string[]>();
	for (const l of data.links) down.set(l.source, [...(down.get(l.source) ?? []), l.target]);
	const t = cheeseTree((id) => byId.has(id), (id) => up.get(id), (id) => down.get(id) ?? []);
	if (t.ids.length < 2 || !byId.has(ROOT)) return null;
	const name = (id: string) => `${tag}${id}`;
	const colour = byId.get('rennetCurd')?.group ?? 7;
	const copy = (id: string): Node => {
		const m = t.made.get(id);
		const base = byId.get(id) ?? ({ id, label: m?.label ?? id, group: colour, niche: 0, x: 0, y: 0, w: 0, h: 0, dist: 0 } as Node);
		return { ...base, id: name(id), specimen: id, panel: undefined, table: undefined, step: base.example ? undefined : (t.stepOf(id) ?? m?.step) };
	};
	const l = lay({
		...data,
		nodes: [{ ...byId.get(ROOT)! }, ...t.ids.map(copy)],
		links: [{ source: ROOT, target: name(DISC), weight: 1 }, ...[...t.parent].map(([k, p]) => ({ source: name(p), target: name(k), weight: 1 }))],
		splits: [],
	});
	const N = (id: string) => l.tree.byId.get(name(id))!;
	const top = N(DISC);
	const all = t.ids.map(N);
	const kids = new Map(all.map((n) => [n, (t.children.get(n.specimen!) ?? []).map(N)]));
	const kidsOf = (n: Node) => kids.get(n)!;
	const parentOf = new Map(all.filter((n) => n !== top).map((n) => [n, N(t.parent.get(n.specimen!)!)]));
	const depth = new Map<Node, number>([[top, 0]]);
	for (const n of all) if (n !== top) depth.set(n, depth.get(parentOf.get(n)!)! + 1);

	const cat = new Map<Node, number>();
	const count = (n: Node): number => {
		const ks = kidsOf(n);
		if (!ks.length) return 1;
		const leaves = ks.filter((k) => !kidsOf(k).length).length;
		const v = Math.max(leaves, n.everyone?.length ?? n.offTable?.length ?? 0) + ks.filter((k) => kidsOf(k).length).reduce((s, k) => s + count(k), 0);
		cat.set(n, v);
		return v;
	};
	count(top);
	const width = (n: Node): number => l.sizes.lineWidth(n) ?? 0;
	const rC = Math.max(4.5 * (NODE_H / 2) * MILK * sizeOf(cat.get(top)!), width(top) / 2 + 2 * CORNER + G);
	Object.assign(top, { round: true, w: 2 * rC, h: 2 * rC });
	const ring = (n: Node) => n === top || (depth.get(n)! <= 2 && kidsOf(n).some((k) => kidsOf(k).length > 0));
	const roots = all.filter((n) => n !== top && ring(parentOf.get(n)!) && !ring(n));
	const isRoot = new Set(roots);
	const inner = new Set(roots.filter((r) => parentOf.get(r) === top));
	const outer = roots.filter((r) => !inner.has(r));
	const rings = all.filter(ring);

	const pill = (n: Node): Box => ({ x0: n.x - n.w / 2, x1: n.x + n.w / 2, y0: n.y - n.h / 2, y1: n.y + n.h / 2 });
	const shade = (n: Node): Box => ({ x0: n.x - n.w / 2 - toolbarOverhang(n), x1: n.x + n.w / 2, y0: n.y - n.h / 2 - toolbarHeight(n), y1: n.y + n.h / 2 });
	const ext = (n: Node) => Math.hypot(n.w / 2 + toolbarOverhang(n), n.h / 2 + toolbarHeight(n));
	const labelled = all.filter((n) => n !== top && n.step);
	const font = (n: Node) => l.labels.stepLabelFont(n);
	const labelSize = (n: Node): Point => [l.labels.stepLabelWidth.get(n) ?? 0, font(n) * (1.3 + (l.labels.labelTextLines(n).length - 1) * LABEL_LEADING)];
	const legRoom = (n: Node) => (n.step ? Math.max(...labelSize(n)) : 0) + headLength(width(n)) + 2 * G;
	const band = (p: Node) => (p === top ? 0 : kidsOf(p).reduce((s, k) => s + width(k), 0) + 2 * CORNER);

	const lanes = (n: Node) => [...kidsOf(n)].sort((a, b) => Number(kidsOf(a).length > 0) - Number(kidsOf(b).length > 0) || daysOf(a) - daysOf(b));
	const turns = new Map<string, ((n: Node) => Block)[]>();
	const turned = (sx: number, sy: number) => {
		const key = `${sx},${sy}`;
		if (!turns.has(key)) turns.set(key, builds(sx, sy));
		return turns.get(key)!;
	};
	const builds = (sx: number, sy: number) => ASPECTS.map((aspect) =>
		blockBuilder({
			lanesOf: lanes,
			atomParts: (n) => [{ box: flip(moveBox(shade(n), -n.x, -n.y), sx, sy) }],
			legOf: (n) => ({ entry: isRoot.has(n) ? -n.w / 2 : -n.w / 2 - headLength(width(n)) - 2 * CORNER - width(n), leg: 0, edge: -n.w / 2 + 1 }),
			attached: () => false,
			trunkAt: (n, wt) => {
				const bar = toolbarOf(n).sections;
				if (sy > 0 || !bar.length) return undefined;
				const lo = Math.min(...bar.map((s) => s.x0)) - n.x;
				const [a, b] = sx > 0 ? [lo, n.w / 2] : [-n.w / 2, -lo];
				const spots = [-n.w / 2 + CORNER + wt / 2, n.w / 2 - CORNER - wt / 2];
				return spots.find((x) => x + wt / 2 < a - G / 2 || x - wt / 2 > b + G / 2) ?? spots[0];
			},
			lineWidth: width,
			gap: G,
			aspect,
			keep: true,
		}),
	);
	const builders = turned(1, 1);
	for (const n of all) [n.x, n.y] = [0, 0];

	const mouth = (width(top) + 4 * G) / 1500;
	const START = facing + mouth / 2;
	const need = outer.map((r) => {
		const b = builders[3](r).box;
		return (b.x1 - b.x0) * (b.y1 - b.y0);
	});
	const least = outer.map((r) => Math.min(...builders.map((b) => b(r).box).map((b) => Math.min(b.x1 - b.x0, b.y1 - b.y0))) + 2 * G);
	const guess = 1500;
	let weights = need.map((x) => x / need.reduce((s, y) => s + y, 0));
	for (let i = 0; i < 20; i++) {
		const floor = weights.map((w, j) => Math.max(w, least[j] / guess / (2 * Math.PI)));
		const t = floor.reduce((s, y) => s + y, 0);
		weights = floor.map((w) => w / t);
	}
	const total = 1;
	let a = START;
	const span = new Map(
		outer.map((r, i) => {
			const s: [number, number] = [a, a + (weights[i] / total) * (2 * Math.PI - mouth)];
			a = s[1];
			return [r, s];
		}),
	);
	const interval = (n: Node): [number, number] => {
		if (span.has(n)) return span.get(n)!;
		const s = kidsOf(n).map(interval);
		return [Math.min(...s.map((x) => x[0])), Math.max(...s.map((x) => x[1]))];
	};
	const angle = (n: Node) => {
		const [a0, a1] = interval(n);
		return (a0 + a1) / 2;
	};
	const reach = (n: Node, t: number) => Math.abs(Math.cos(t)) * (n.w / 2 + toolbarOverhang(n)) + Math.abs(Math.sin(t)) * (n.h / 2 + toolbarHeight(n));
	const leg = (n: Node, t: number) => {
		const [w, h] = n.step ? labelSize(n) : [0, 0];
		return Math.abs(Math.cos(t)) * w + Math.abs(Math.sin(t)) * h + headLength(width(n)) + 2 * G;
	};
	const diag = (r: Node) => Math.min(...builders.map((b) => b(r).box).map((b) => Math.hypot(b.x1 - b.x0, b.y1 - b.y0)));
	const room = Math.max(0, ...[...inner].map((r) => rC * Math.SQRT2 + legRoom(r) + 2 * G + diag(r)));
	const rad = new Map<Node, number>([[top, 0]]);
	const bandEnd = (n: Node) => (n === top ? ext(top) : rad.get(n)! + ext(n) + band(n));
	for (const n of rings)
		if (n !== top) {
			const t = angle(n);
			rad.set(n, Math.max(bandEnd(parentOf.get(n)!) + leg(n, t) + reach(n, t), parentOf.get(n) === top ? room - ext(n) - 2 * CORNER : 0));
			[n.x, n.y] = [rad.get(n)! * Math.cos(t), rad.get(n)! * Math.sin(t)];
		}
	const floorOf = (r: Node) => bandEnd(parentOf.get(r)!) + leg(r, angle(r));
	const rB = Math.max(...outer.map(floorOf));

	const overlap = (p: Box, q: Box, g: number) => p.x0 < q.x1 + g && q.x0 < p.x1 + g && p.y0 < q.y1 + g && q.y0 < p.y1 + g;
	type Taken = { box: Box; parts: Box[]; lane: [Point, Point]; own?: Node; hw?: number };
	const CELL = 400;
	const grid = new Map<string, Taken[]>();
	const cells = (b: Box) => {
		const out: string[] = [];
		for (let i = Math.floor((b.x0 - G) / CELL); i <= Math.floor((b.x1 + G) / CELL); i++) for (let j = Math.floor((b.y0 - G) / CELL); j <= Math.floor((b.y1 + G) / CELL); j++) out.push(`${i},${j}`);
		return out;
	};
	const reachOf = (box: Box, lane: [Point, Point], hw = 0) => (lane[0][0] === lane[1][0] && lane[0][1] === lane[1][1] ? box : union([box, boxAround(lane, hw)]));
	const take = (o: Taken) => {
		for (const c of cells(reachOf(o.box, o.lane, o.hw))) grid.set(c, [...(grid.get(c) ?? []), o]);
	};
	const around = (box: Box, lane: [Point, Point], hw: number) => new Set(cells(reachOf(box, lane, hw)).flatMap((c) => grid.get(c) ?? []));
	const free = (box: Box, parts: Box[], lane: [Point, Point], hw: number, mine?: Node) =>
		[...around(box, lane, hw)].every(
			(o) =>
				(!overlap(box, o.box, G) || parts.every((p) => o.parts.every((q) => !overlap(p, q, G)))) &&
				(o.own === mine || !segHits(lane[0], lane[1], o.box, G / 2 + hw) || o.parts.every((q) => !segHits(lane[0], lane[1], q, G / 2 + hw))) &&
				(!segHits(o.lane[0], o.lane[1], box, G / 2 + (o.hw ?? 0)) || parts.every((q) => !segHits(o.lane[0], o.lane[1], q, G / 2 + (o.hw ?? 0)))),
		);
	const placed = new Map<Node, Placed>();
	const corners = (b: Box): Point[] => [
		[b.x0, b.y0],
		[b.x1, b.y0],
		[b.x0, b.y1],
		[b.x1, b.y1],
	];
	const place = (root: Node, first: boolean) => {
		const [s0, s1] = span.get(root)!;
		const p = parentOf.get(root)!;
		const a0 = depth.get(p) === 2 ? interval(p)[0] : s0;
		const a1 = s1;
		const wall = { hs: [below(a1, G / 2), ...(first ? [above(s0, G / 2)] : [])], mid: (s0 + s1) / 2 };
		const inside = (b: Box) => corners(b).every((c) => holds(wall, c));
		const lean = Math.min(0.5 * (a1 - a0), 0.02);
		const floor = floorOf(root);
		const start = bandEnd(p);
		let best: Placed | null = null;
		for (let i = SWEEP - 1; i >= 0; i--) {
			const phi = a0 + lean + ((a1 - a0 - 2 * lean) * (i + 0.5)) / SWEEP;
			const u: Point = [Math.cos(phi), Math.sin(phi)];
			const sx = u[0] >= 0 ? 1 : -1;
			const sy = u[1] >= 0 ? 1 : -1;
			for (const build of turned(sx, sy)) {
				const b = build(root);
				const box = flip(b.box, sx, sy);
				const at = (d: number) => moveBox(box, d * u[0], d * u[1]);
				let lo = 0;
				let hi = floor + Math.hypot(box.x1 - box.x0, box.y1 - box.y0) + 1;
				for (let k = 0; k < 26; k++) {
					const m = (lo + hi) / 2;
					if (near(at(m)) >= floor) hi = m;
					else lo = m;
				}
				for (let d = hi; d < hi + 8000; d += STEP) {
					const B = at(d);
					if (best && far(B) >= best.far) break;
					if (!inside(B)) continue;
					const T: Point = [d * u[0], d * u[1]];
					const parts = b.parts.map((q) => moveBox(flip(q.box, sx, sy), T[0], T[1]));
					const lane: [Point, Point] = [[start * u[0], start * u[1]], [T[0] - u[0] * edge(root, u), T[1] - u[1] * edge(root, u)]];
					if (!free(B, parts, lane, width(root) / 2, p)) continue;
					best = { b, sx, sy, T, far: far(B), box: B, parts, lane };
					break;
				}
			}
		}
		if (!best) throw new Error(`MilkGraph: no room in the cheese disc for ${root.specimen}`);
		take({ box: best.box, parts: best.parts, lane: best.lane, hw: width(root) / 2 });
		placed.set(root, best);
	};
	const tube = (a: Point, b: Point, hw: number): Box[] => {
		const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / hw));
		return Array.from({ length: n + 1 }, (_, i) => {
			const [x, y] = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n];
			return { x0: x - hw, x1: x + hw, y0: y - hw, y1: y + hw };
		});
	};
	const none: [Point, Point] = [
		[0, 0],
		[0, 0],
	];
	take({ box: pill(top), parts: [pill(top)], lane: none });
	const block = (bs: Box[], own?: Node) => {
		for (const s of bs) take({ box: s, parts: [s], lane: none, own });
	};
	block(tube([F[0] * 2 * rB, F[1] * 2 * rB], [0, 0], width(top) / 2 + G));
	for (const n of kidsOf(top).filter((k) => !inner.has(k))) {
		block([shade(n)]);
		block(tube([0, 0], [n.x, n.y], width(n) / 2 + G));
	}
	for (const p of rings) {
		if (p === top) continue;
		const q = parentOf.get(p)!;
		if (q !== top) {
			const t = angle(p);
			const from = bandEnd(q) - band(q);
			block([shade(p)]);
			block(tube([from * Math.cos(t), from * Math.sin(t)], [p.x, p.y], width(p) / 2 + G));
		}
		const r0 = bandEnd(p) - band(p);
		const mid = (r0 + bandEnd(p)) / 2;
		const [i0, i1] = interval(p);
		const lo = Math.min(i0, angle(p));
		const hi = Math.max(i1, angle(p));
		const hw = band(p) / 2;
		const k = Math.max(1, Math.ceil(((hi - lo) * mid) / hw));
		const pts = Array.from({ length: k + 1 }, (_, i): Point => [mid * Math.cos(lo + ((hi - lo) * i) / k), mid * Math.sin(lo + ((hi - lo) * i) / k)]);
		for (let i = 0; i < k; i++) block(tube(pts[i], pts[i + 1], hw), p);
	}
	outer.forEach((r, i) => place(r, i === 0));
	const hole = Math.min(...rings.filter((n) => n !== top).map((n) => Math.hypot(n.x, n.y) + ext(n) + 2 * CORNER)) - G;
	const nest = (root: Node) => {
		let best: Placed | null = null;
		for (let i = 0; i < 4 * SWEEP; i++) {
			const phi = (2 * Math.PI * (i + 0.5)) / (4 * SWEEP);
			const u: Point = [Math.cos(phi), Math.sin(phi)];
			const sx = u[0] >= 0 ? 1 : -1;
			const sy = u[1] >= 0 ? 1 : -1;
			for (const build of turned(sx, sy)) {
				const b = build(root);
				const box = flip(b.box, sx, sy);
				for (let d = rC * Math.SQRT2 + leg(root, phi) + G; ; d += STEP) {
					const B = moveBox(box, d * u[0], d * u[1]);
					if (far(B) > hole || (best && far(B) >= best.far)) break;
					const T: Point = [d * u[0], d * u[1]];
					const parts = b.parts.map((q) => moveBox(flip(q.box, sx, sy), T[0], T[1]));
					const lane: [Point, Point] = [
						[u[0] * (rC * Math.SQRT2 + 1), u[1] * (rC * Math.SQRT2 + 1)],
						[T[0] - u[0] * edge(root, u), T[1] - u[1] * edge(root, u)],
					];
					if (!free(B, parts, lane, width(root) / 2)) continue;
					best = { b, sx, sy, T, far: far(B), box: B, parts, lane };
					break;
				}
			}
		}
		if (!best) throw new Error(`MilkGraph: no room inside the cheese disc for ${root.specimen}`);
		take({ box: best.box, parts: best.parts, lane: best.lane, hw: width(root) / 2 });
		placed.set(root, best);
	};
	for (const r of inner) nest(r);

	const routes = new Map<Node, ArrowRoute>();
	for (const r of roots) {
		const { b, sx, sy, T } = placed.get(r)!;
		const to = ([x, y]: Point): Point => [sx * x + T[0], sy * y + T[1]];
		for (const [n, p] of b.at) [n.x, n.y] = to(p);
		for (const [n, rt] of b.routes) routes.set(n, { points: rt.points.map(to), bends: [...rt.bends] });
	}

	const under = (n: Node): Node[] => [n, ...kidsOf(n).flatMap(under)];
	const famous = (f: Node) => {
		const shown = under(f).filter((n) => n !== f && n.image);
		return [...shown].filter((n) => n.fame).sort((a, b) => a.fame! - b.fame!)[0] ?? shown.find((n) => n.standing === 'famous') ?? shown[0];
	};
	const heroes: Hero[] = [];
	const families = all.filter((n) => FAMILY_IDS.has(n.specimen!));
	const typical = families.map((f) => f.h).sort((a, b) => a - b)[Math.floor(families.length / 2)] ?? NODE_H;
	for (const f of families) {
		const cheese = famous(f);
		if (!cheese) continue;
		const r = 1.75 * Math.max(f.h, typical);
		const t = Math.atan2(f.y, f.x);
		const own = placed.get(f)?.box;
		for (let d = Math.hypot(f.x, f.y) + ext(f) + r; d < 1e5; d += STEP) {
			const c: Point = [d * Math.cos(t), d * Math.sin(t)];
			const b = { x0: c[0] - r, x1: c[0] + r, y0: c[1] - r, y1: c[1] + r };
			if ((own && overlap(b, own, G)) || !free(b, [b], [c, c], 0)) continue;
			take({ box: b, parts: [b], lane: none });
			heroes.push({ x: c[0], y: c[1], r, cheese, family: f });
			break;
		}
	}
	const heroBoxes = () => heroes.map((h) => ({ x0: h.x - h.r, x1: h.x + h.r, y0: h.y - h.r, y1: h.y + h.r }));

	const straight = (from: Point, c: Node, p?: Node): ArrowRoute => {
		const d = unit(c.x - from[0], c.y - from[1]);
		const s0 = p && !p.round ? (slab(pill(p), from, d)?.[1] ?? 0) : 0;
		const s1 = slab(pill(c), from, d)?.[0] ?? Math.hypot(c.x - from[0], c.y - from[1]);
		return {
			points: [
				[from[0] + d[0] * s0, from[1] + d[1] * s0],
				[from[0] + d[0] * s1, from[1] + d[1] * s1],
			],
			bends: [0, 0],
		};
	};
	for (const c of kidsOf(top)) routes.set(c, straight([top.x, top.y], c, top));
	for (const p of rings) {
		if (p === top) continue;
		const tp = Math.atan2(p.y, p.x);
		const u: Point = [Math.cos(tp), Math.sin(tp)];
		const v: Point = [-u[1], u[0]];
		const ks = kidsOf(p)
			.map((c) => ({ c, d: angleDiff(Math.atan2(c.y, c.x), tp), w: width(c) }))
			.sort((a, b) => b.d - a.d);
		const base = Math.hypot(p.x, p.y) + ext(p) + 2 * CORNER;
		const ra = new Map<Node, number>();
		const inset = new Map<Node, number>();
		let cum = 0;
		for (const k of ks.filter((k) => k.d >= 0)) {
			ra.set(k.c, base + cum + k.w / 2);
			inset.set(k.c, cum);
			cum += k.w;
		}
		cum = 0;
		for (const k of ks.filter((k) => k.d < 0).reverse()) {
			ra.set(k.c, base + cum + k.w / 2);
			inset.set(k.c, cum);
			cum += k.w;
		}
		const step = Math.min(ARC_STEP, Math.sqrt(2 / Math.max(...ra.values())));
		let o = ks.reduce((s, k) => s + k.w, 0) / 2;
		for (const { c, w } of ks) {
			o -= w / 2;
			const from: Point = [p.x + v[0] * o, p.y + v[1] * o];
			const s0 = slab(pill(p), from, u)?.[1] ?? 0;
			const P0: Point = [from[0] + u[0] * s0, from[1] + u[1] * s0];
			const R = ra.get(c)!;
			const fu = from[0] * u[0] + from[1] * u[1];
			const s = -fu + Math.sqrt(Math.max(0, fu * fu - (from[0] ** 2 + from[1] ** 2) + R * R));
			const P1: Point = [from[0] + u[0] * s, from[1] + u[1] * s];
			const f1 = Math.atan2(P1[1], P1[0]);
			const tc = Math.atan2(c.y, c.x);
			const sweep = angleDiff(tc, f1);
			const r1 = CORNER + inset.get(c)! + w / 2;
			const ahead = slab(pill(c), from, u);
			o -= w / 2;
			const hit: Point | null = ahead && ahead[0] > s0 ? [from[0] + u[0] * ahead[0], from[1] + u[1] * ahead[0]] : null;
			if (Math.abs(sweep) * R < 1.2 * r1 + CORNER + w / 2 && hit && all.every((n) => n === c || n === p || !segHits(P0, hit, shade(n), w / 2))) {
				routes.set(c, { points: [P0, hit], bends: [0, 0] });
				continue;
			}
			const d0 = Math.sign(sweep) * Math.min(Math.abs(sweep), (1.2 * r1) / R);
			const rest = sweep - d0;
			const a0 = f1 + d0;
			const grid = Array.from({ length: Math.ceil(Math.abs(rest) / step) + 2 }, (_, i) => (Math.floor(a0 / step) + (rest > 0 ? 1 + i : -i)) * step).filter((g) => (g - a0) * Math.sign(rest) > 1e-9 && (a0 + rest - g) * Math.sign(rest) > 1e-9);
			const arc = [a0, ...grid, ...(Math.abs(rest) > 1e-9 ? [a0 + rest] : [])].map((a): Point => [R * Math.cos(a), R * Math.sin(a)]);
			const last = arc.at(-1)!;
			const dir: Point = [Math.cos(tc), Math.sin(tc)];
			const s1 = slab(pill(c), last, dir)?.[0] ?? 0;
			const end: Point = [last[0] + dir[0] * s1, last[1] + dir[1] * s1];
			routes.set(c, { points: [P0, P1, ...arc, end], bends: [0, r1, ...arc.slice(0, -1).map(() => R), CORNER + w / 2, 0] });
		}
	}

	const rim = Math.max(...all.map((n) => far(shade(n))), ...heroBoxes().map(far), ...[...routes.values()].flatMap((r) => r.points.map(([x, y]) => Math.hypot(x, y)))) + G;
	const port: Port = { at: [top.x + F[0] * rim, top.y + F[1] * rim], dir: [-F[0], -F[1]], width: width(top) };
	const mouthEnd = (from: Point | ArrowRoute): ArrowRoute => {
		const lip: Point = [top.x + (F[0] * top.w) / 2, top.y + (F[1] * top.h) / 2];
		if (isPoint(from)) return { points: [from, lip], bends: [0, 0] };
		return { points: [...from.points, lip], bends: [...from.bends.slice(0, -1), CORNER + width(top) / 2, 0] };
	};
	routes.set(top, mouthEnd(port.at));

	const segments = all.flatMap((n) => {
		const r = routes.get(n);
		return r ? r.points.slice(1).map((q, i): [Point, Point, number] => [r.points[i], q, width(n) / 2]) : [];
	});
	const pills = [...all.map(shade), ...heroBoxes()];
	const labelBox = new Map<Node, Box>();
	for (const n of labelled) {
		const pts = routes.get(n)!.points;
		const B = pts.at(-1)!;
		const d = unit(B[0] - pts.at(-2)![0], B[1] - pts.at(-2)![1]);
		const A: Point = parentOf.get(n) === top ? [top.x + d[0] * rC, top.y + d[1] * rC] : pts.at(-2)!;
		const q: Point = [-d[1], d[0]];
		const [w, h] = labelSize(n);
		const off = width(n) / 2 + 6 + Math.abs(q[0]) * (w / 2) + Math.abs(q[1]) * (h / 2);
		const tries = [0.5, 0.35, 0.65, 0.2, 0.8].flatMap((f) =>
			[1, -1].map((side): Box => {
				const cx = A[0] + (B[0] - A[0]) * f + q[0] * side * off;
				const cy = A[1] + (B[1] - A[1]) * f + q[1] * side * off;
				return { x0: cx - w / 2, x1: cx + w / 2, y0: cy - h / 2, y1: cy + h / 2 };
			}),
		);
		const clear = (b: Box) =>
			pills.every((p) => !(b.x0 < p.x1 && p.x0 < b.x1 && b.y0 < p.y1 && p.y0 < b.y1)) &&
			[...labelBox.values()].every((p) => !(b.x0 < p.x1 + 4 && p.x0 < b.x1 + 4 && b.y0 < p.y1 + 4 && p.y0 < b.y1 + 4)) &&
			segments.every(([a, c, r]) => !segHits(a, c, b, r + 2));
		labelBox.set(n, tries.find(clear) ?? tries[0]);
	}

	const kept = new Set(all);
	const arrows = l.arrows.arrows.filter((a) => kept.has(a.target));
	const lineBox = (n: Node) => boxAround(routes.get(n)!.points, width(n) + headWidth(width(n)));
	const box = union([...pills, ...labelBox.values(), ...all.filter((n) => routes.has(n)).map(lineBox)]);

	const at = (dx: number, dy: number, from?: Point | ArrowRoute): GraphLayout => {
		const back = ([x, y]: Point): Point => [x - dx, y - dy];
		if (from) routes.set(top, mouthEnd(isPoint(from) ? back(from) : { points: from.points.map(back), bends: from.bends }));
		for (const n of all) [n.x, n.y] = [n.x + dx, n.y + dy];
		const by = ([x, y]: Point): Point => [x + dx, y + dy];
		const still: ArrowRoute = { points: [[top.x, top.y], [top.x + 1, top.y]], bends: [0, 0] };
		const routeOf = (n: Node): ArrowRoute => {
			const r = routes.get(n);
			return r ? { points: r.points.map(by), bends: r.bends } : still;
		};
		const drawn = (r: ArrowRoute) => (inward ? { points: [...r.points].reverse(), bends: [...r.bends].reverse() } : r);
		const moved = new Map([...labelBox].map(([n, b]) => [n, moveBox(b, dx, dy)]));
		const lines = (n: Node) => {
			const b = moved.get(n)!;
			const f = font(n);
			return l.labels.labelTextLines(n).map((said, i) => ({ said, y: b.y0 + f + i * f * LABEL_LEADING }));
		};
		const none = (n: Node): CardChainPlacement => ({ font: 0, left: n.x, top: n.y, height: 0, strip: null, area: { x0: n.x, x1: n.x, y0: n.y, y1: n.y } });
		const sub = assemble(l, {
			arrowOutline: new Map(l.arrows.arrows.map((a) => [a, new Path2D(arrowOutlinePath(drawn(routeOf(a.target)), width(a.target), a.made))])),
			arrowCentreLine: new Map(l.arrows.arrows.map((a) => [a, new Path2D(centreLinePath(routeOf(a.target)))])),
			arrowBox: new Map(l.arrows.arrows.map((a) => [a, boxAround(routeOf(a.target).points, width(a.target) + headWidth(width(a.target)))])),
			stepLabelX: (n) => {
				const b = moved.get(n);
				return b ? (b.x0 + b.x1) / 2 : n.x;
			},
			stepLabelLines: (n) => (moved.has(n) ? lines(n) : []),
			stepLabelBox: (n) => moved.get(n) ?? { x0: n.x, x1: n.x, y0: n.y, y1: n.y },
			cardChainOf: none,
			lastLegY: (n) => n.y,
		});
		const has = new Set(labelled);
		for (const h of heroes) [h.x, h.y] = [h.x + dx, h.y + dy];
		return {
			...sub,
			heroes,
			parent: parentOf,
			children: new Map(all.filter((n) => kidsOf(n).length).map((n) => [n, kidsOf(n)])),
			nodesWithStepLabel: labelled,
			nodesWithCardChain: [],
			hasStepLabel: (n) => has.has(n),
			hasCardChain: () => false,
		};
	};
	const part: DiscPart = {
		top,
		kept,
		arrows,
		box,
		port,
		facing,
		at,
	};
	return part;
};
