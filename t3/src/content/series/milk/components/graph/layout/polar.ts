import { CORNER, headWidth, type Node } from '../client/base';
import type { ProductTree, NodeSizes, StepLabelSizes, RulerAndPanelContents, ArrowPaths, StepLabelPlacement, CheesePanels, ArrowRoute, Box, Point, CardChainPlacement } from './types';
import { arrowOutlinePath, centreLinePath, offsetRoute } from './arrowShape';
import { toolbarHeight } from '../toolbar';
import { type Shift, type Region, SAME, at, boxAt, union, boxAround, moveBox, hits, far, spanAt, angleIn, fits, area, reach, settle, above, below, wedge, anywhere } from './polarGeom';
import { blockBuilder, leave, type Part, type Block } from './polarBlock';

const G = 16;
const FILL = 0.5;
const PASSES = 3;
const BIG = 0.06;
const BLOCK = 40;
const ASPECT = 1.2;

interface PolarInputs {
	tree: ProductTree;
	sizes: NodeSizes;
	labels: StepLabelSizes;
	contents: RulerAndPanelContents;
	arrows: ArrowPaths;
	placed: StepLabelPlacement;
	panels: CheesePanels;
	inward?: boolean;
}

type Spot = { x: number; y: number; m: number };
type Strand = { node: Node; E: Point; edge: Point; dx: number; rule: 'x' | 'y' };
type Band = { rho: number; strands: Strand[] };
type Fan = { O: Point; phi: number; lo: Band[]; hi: Band[] };
type Cand = { spot: Spot; box: Box; pad: Box; strand: Strand };

const angleDiff = (a: number, b: number) => {
	const d = a - b;
	return d - 2 * Math.PI * Math.round(d / (2 * Math.PI));
};

export const arrangePolar = ({ tree, sizes, labels, contents, arrows, placed, panels, inward }: PolarInputs) => {
	const { root, childrenOf } = tree;
	const { lineWidth, milkRadius: R, arrowheadLength } = sizes;
	const cx = root.x;
	const cy = root.y;

	const hidden = new Set<Node>();
	const offspring = (k: Node) => [...childrenOf(k), ...(contents.busUnder.get(k) ?? [])];
	const lanesOf = (k: Node): Node[] => {
		if (!k.hub) return [k];
		hidden.add(k);
		return offspring(k).flatMap(lanesOf);
	};
	const lanes = new Map<Node, Node[]>();
	const count = new Map<Node, number>();
	const collect = (n: Node): number => {
		const ls = offspring(n).flatMap(lanesOf);
		lanes.set(n, ls);
		const c = 1 + ls.reduce((t, k) => t + collect(k), 0);
		count.set(n, c);
		return c;
	};
	collect(root);
	const lanesOfNode = (n: Node) => lanes.get(n) ?? [];
	const open = (n: Node) => n === root || (lanesOfNode(n).length > 0 && count.get(n)! > BLOCK);
	const width = (ns: Node[]) => ns.reduce((t, k) => t + lineWidth(k), 0);
	const lead = (n: Node) => lineWidth(n) + 2 * CORNER + 4;

	const labelled = new Set(labels.nodesWithStepLabel);
	const chained = new Set(labels.nodesWithCardChain);
	const label = new Map(labels.nodesWithStepLabel.map((n) => [n, { x: placed.stepLabelX(n), lines: placed.stepLabelLines(n), box: placed.stepLabelBox(n) }]));
	const chain = new Map(labels.nodesWithCardChain.map((n) => [n, placed.cardChainOf(n)]));
	const legY = new Map(tree.nodes.map((n) => [n, placed.lastLegY(n)]));
	const oldRoute = new Map(arrows.arrows.map((a) => [a.target, arrows.routeOf(a.target)]));

	const rel = (b: Box, n: Node): Box => moveBox(b, -n.x, -n.y);
	const pill = (n: Node): Box => ({ x0: n.x - n.w / 2, x1: n.x + n.w / 2, y0: n.y - n.h / 2 - toolbarHeight(n), y1: n.y + n.h / 2 });
	const ownBoxes = (n: Node): Box[] => [
		pill(n),
		...(labelled.has(n) && !hidden.has(n) ? [label.get(n)!.box] : []),
		...(chained.has(n) ? [chain.get(n)!.area] : []),
	];
	const atomParts = (n: Node): Part[] => {
		const parts: Part[] = ownBoxes(n).map((b) => ({ box: rel(b, n) }));
		if (panels.panels.has(n)) parts.push({ box: rel(panels.panelBox(n), n), anchor: 0 });
		for (const k of contents.hungUnderRuler.get(n) ?? []) {
			for (const b of ownBoxes(k)) parts.push({ box: rel(b, n), anchor: 0 });
			const r = oldRoute.get(k);
			if (r) parts.push({ box: rel(boxAround(r.points, lineWidth(k)), n), anchor: 0 });
		}
		return parts;
	};
	const legOf = (n: Node) => ({
		entry: Math.min(-n.w / 2 - arrowheadLength(n) - 2 * CORNER - lineWidth(n), ...ownBoxes(n).slice(1).map((b) => b.x0 - n.x - G)),
		leg: (legY.get(n) ?? n.y) - n.y,
		edge: -n.w / 2 + 1,
	});
	const blockOf: (n: Node) => Block = blockBuilder({
		lanesOf: (n) => (open(n) ? [] : lanesOfNode(n)),
		atomParts,
		legOf,
		attached: (n) => panels.panels.has(n) || contents.hungUnderRuler.has(n),
		lineWidth,
		gap: G,
		aspect: ASPECT,
	});

	const bboxes = new Map<Node, Box[]>();
	const bboxRaw = (n: Node, m: number): Box => {
		const b = blockOf(n);
		const boxes = b.parts.map(({ box, anchor }) => (m === 1 ? box : anchor !== undefined ? moveBox(box, -2 * anchor, 0) : { x0: -box.x1, x1: -box.x0, y0: box.y0, y1: box.y1 }));
		return union([...boxes, boxAround([[m * b.entry, b.leg]], lineWidth(n))]);
	};
	const bboxOf = (n: Node, m: number): Box => {
		let c = bboxes.get(n);
		if (!c) bboxes.set(n, (c = [bboxRaw(n, -1), bboxRaw(n, 1)]));
		return c[m > 0 ? 1 : 0];
	};
	const area0 = (n: Node) => {
		const b = bboxOf(n, 1);
		return (b.x1 - b.x0 + G) * (b.y1 - b.y0 + G);
	};

	const est = new Map<Node, number>();
	const own = (n: Node) => area0(n) / FILL;
	const estimate = (n: Node): number => {
		const v = own(n) + (open(n) ? lanesOfNode(n).reduce((t, k) => t + estimate(k), 0) : 0);
		est.set(n, v);
		return v;
	};
	estimate(root);
	const W = (n: Node) => est.get(n)!;

	const split = (ks: Node[]) => {
		const lo: Node[] = [];
		const hi: Node[] = [];
		let [a, b] = [0, 0];
		for (const k of [...ks].sort((p, q) => W(q) - W(p))) {
			if (a <= b) {
				lo.push(k);
				a += W(k);
			} else {
				hi.push(k);
				b += W(k);
			}
		}
		return { lo, hi, wlo: a, whi: b };
	};
	const sides = (g: Region, phi: number, half: number): [Region, Region] => [
		{ hs: [...g.hs, below(phi, half)], mid: angleIn(g, phi) - 0.25 },
		{ hs: [...g.hs, above(phi, half)], mid: angleIn(g, phi) + 0.25 },
	];
	const halfOf = (n: Node) => width(lanesOfNode(n)) / 2 + G + CORNER;
	const plan = (n: Node, g: Region, r: number) => {
		const { wlo, whi } = split(lanesOfNode(n));
		const b = bboxOf(n, 1);
		const rs = r + Math.hypot(b.x1 - b.x0, b.y1 - b.y0);
		let [lo, hi] = spanAt(g, r);
		for (let i = 0; i < 22; i++) {
			const mid = (lo + hi) / 2;
			const [sl, sh] = sides(g, mid, halfOf(n));
			if (reach(sl, rs, wlo) > reach(sh, rs, whi)) lo = mid;
			else hi = mid;
		}
		return (lo + hi) / 2;
	};

	const candidate = (n: Node, g: Region, t: number, rmin: number, s: number, fromMilk = false): Cand | null => {
		const rule: 'x' | 'y' = fromMilk || Math.abs(Math.cos(t)) > Math.abs(Math.sin(t)) ? 'y' : 'x';
		const tx = rule === 'y' ? Math.cos(t) : -s * Math.sin(t);
		const m = tx >= 0 ? 1 : -1;
		const b = bboxOf(n, m);
		const l = rule === 'x' ? lead(n) : 0;
		const padded = m === 1 ? { ...b, x0: b.x0 - l } : { ...b, x1: b.x1 + l };
		const pad = settle(padded, t, rmin);
		if (!fits(g, pad)) return null;
		const x = pad.x0 - padded.x0;
		const y = pad.y0 - padded.y0;
		const k = blockOf(n);
		return {
			spot: { x, y, m },
			box: moveBox(b, x, y),
			pad,
			strand: { node: n, E: [x + m * k.entry, y + k.leg], edge: [x + m * k.edge, y + k.leg], dx: m, rule },
		};
	};
	const nearest = (n: Node, g: Region, rmin: number, want: number, s: number, fromMilk = false): Cand => {
		for (let r = rmin, i = 0; ; r += 0.1 * rmin + 20, i++) {
			const [a, b] = spanAt(g, r);
			const step = Math.max(4 / r, (b - a) / 150);
			for (let k = 0; k * step <= Math.max(b - a, 0) + step; k++)
				for (const t of k ? [want + k * step, want - k * step] : [want]) {
					if (t < a - step || t > b + step) continue;
					const c = candidate(n, g, t, r, s, fromMilk);
					if (c) return c;
				}
			if (i > 60) return candidate(n, anywhere(want), want, r, s, fromMilk)!;
		}
	};
	const tang = (n: Node, t: number) => {
		const b = bboxOf(n, 1);
		return (b.x1 - b.x0) * Math.abs(Math.sin(t)) + (b.y1 - b.y0) * Math.abs(Math.cos(t)) + lead(n) + 2 * G;
	};
	const wide = (g: Region, r: number) => {
		const [a, b] = spanAt(g, r);
		return (b - a) * r;
	};
	const roomFor = (g: Region, r: number, w: number) => {
		if (wide(g, r) >= w) return r;
		let hi = r * 2 + 100;
		while (wide(g, hi) < w && hi < 1e6) hi *= 2;
		let lo = r;
		for (let i = 0; i < 20; i++) {
			const mid = (lo + hi) / 2;
			if (wide(g, mid) < w) lo = mid;
			else hi = mid;
		}
		return hi;
	};

	let spots = new Map<Node, Spot>();
	let fans: Fan[] = [];
	let starts = new Map<Node, ArrowRoute>();
	let measured = new Map<Node, number>();

	const shelf = (g: Region, r: number, ks: Node[], s: number) => {
		const pack = (rail: number) => {
			const rmin = r + rail + G;
			const out: Cand[] = [];
			const [a, b] = spanAt(g, rmin);
			let t = s > 0 ? a : b;
			const step = 6 / rmin;
			for (const k of ks) {
				let got: Cand | null = null;
				for (; s > 0 ? t <= b : t >= a; t += s * step) {
					const c = candidate(k, g, t, rmin, s);
					if (!c) continue;
					const o = out.find((p) => hits(p.pad, c.pad, G));
					if (!o) {
						got = c;
						break;
					}
					t += (s * Math.max(0, Math.min(o.pad.x1 - c.pad.x0, c.pad.x1 - o.pad.x0, o.pad.y1 - c.pad.y0, c.pad.y1 - o.pad.y0) - 6)) / rmin;
				}
				if (!got) break;
				out.push(got);
			}
			return out;
		};
		let got = pack(width(ks));
		if (got.length) got = pack(width(ks.slice(0, got.length))).slice(0, got.length);
		return got;
	};

	const packSide = (g: Region, r0: number, ks: Node[], s: number) => {
		const bands: Band[] = [];
		let r = r0;
		let top = r0;
		const [sa, sb] = spanAt(g, r0 + 1000);
		const mid = (sa + sb) / 2;
		const queue = ks.filter((k) => !open(k)).sort((p, q) => tang(p, mid) - tang(q, mid));
		for (let tries = 0; queue.length && tries < 400; tries++) {
			r = roomFor(g, r, tang(queue[0], mid));
			const got = shelf(g, r, queue, s);
			if (!got.length) {
				r += Math.max(30, 0.05 * r);
				continue;
			}
			bands.push({ rho: r + width(got.map((c) => c.strand.node)) / 2, strands: got.map((c) => c.strand) });
			for (const c of got) spots.set(c.strand.node, c.spot);
			const end = Math.max(...got.map((c) => far(c.box)));
			queue.splice(0, got.length);
			top = Math.max(top, end);
			r = end + G;
		}
		const opens = ks.filter(open).sort((p, q) => W(q) - W(p));
		while (opens.length) {
			const depth = (sum: number) => reach(g, r, sum) - r;
			let best = Infinity;
			let k = 1;
			for (let j = 1, sum = 0; j <= opens.length; j++) {
				sum += W(opens[j - 1]);
				const d = depth(sum);
				const worst = Math.max(...opens.slice(0, j).map((o) => Math.max(W(o) / d / d, (d * d) / W(o))));
				if (worst > best) break;
				best = worst;
				k = j;
			}
			const rail = width(opens.slice(0, k));
			const rmin = r + rail + G;
			const least = (o: Node) => (tang(o, mid) + 2 * G) / rmin;
			const [a0, b0] = spanAt(g, rmin);
			while (k > 1 && opens.slice(0, k).reduce((t, o) => t + least(o), 0) > b0 - a0) k--;
			if (least(opens[0]) > b0 - a0) {
				r = roomFor(g, r, tang(opens[0], mid) + 2 * G + width(opens.slice(0, 1)));
				continue;
			}
			const row = opens.splice(0, k);
			const total = row.reduce((t, o) => t + W(o), 0);
			const [a, b] = spanAt(g, rmin);
			const share = new Map(row.map((o) => [o, Math.max(least(o), ((b - a) * W(o)) / total)]));
			const scale = (b - a) / row.reduce((t, o) => t + share.get(o)!, 0);
			let cut = s > 0 ? a : b;
			const strands: Strand[] = [];
			let end = rmin;
			row.forEach((o, i) => {
				const next = cut + s * share.get(o)! * scale;
				const [x, y] = s > 0 ? [cut, next] : [next, cut];
				const lowEdge = s > 0 ? i === 0 : i === row.length - 1;
				const highEdge = s > 0 ? i === row.length - 1 : i === 0;
				const slot: Region = { hs: [...g.hs, ...(lowEdge ? [] : [above(x, 0)]), ...(highEdge ? [] : [below(y, 0)])], mid: (x + y) / 2 };
				cut = next;
				const c = nearest(o, slot, rmin, plan(o, slot, rmin), s);
				spots.set(o, c.spot);
				strands.push(c.strand);
				const e = Math.max(far(c.box), layOpen(o, slot, c));
				measured.set(o, area(slot, r, e));
				end = Math.max(end, e);
			});
			bands.push({ rho: r + rail / 2, strands });
			top = Math.max(top, end);
			r = end + G;
		}
		return { bands, top };
	};

	const fan = (ks: Node[], O: Point, phi: number, g: Region, rs: number) => {
		const { lo, hi } = split(ks);
		const half = width(ks) / 2 + G + CORNER;
		const [gl, gh] = sides(g, phi, half);
		const a = packSide(gl, rs, lo, -1);
		const b = packSide(gh, rs, hi, 1);
		fans.push({ O, phi, lo: a.bands, hi: b.bands });
		return Math.max(a.top, b.top, rs);
	};

	const layOpen = (n: Node, g: Region, c: Cand): number => {
		const phi = angleIn(g, Math.atan2(c.spot.y, c.spot.x));
		return fan(lanesOfNode(n), [c.spot.x, c.spot.y], phi, g, far(c.box) + G);
	};

	const rootLanes = lanesOfNode(root);
	const total = rootLanes.reduce((t, k) => t + W(k), 0);
	const isBig = (k: Node) => open(k) && W(k) > BIG * total;
	const groups: Node[][] = [];
	for (const k of rootLanes) {
		const last = groups.at(-1);
		if (!isBig(k) && last && !(last.length === 1 && isBig(last[0]))) last.push(k);
		else groups.push([k]);
	}
	const solo = groups.map((ks) => ks.length === 1 && isBig(ks[0]));
	let weight = groups.map((ks) => ks.reduce((t, k) => t + W(k), 0));
	const r0 = R + 2 * G;

	const pass = () => {
		spots = new Map();
		fans = [];
		starts = new Map();
		measured = new Map();
		const sum = weight.reduce((t, w) => t + w, 0);
		let a0 = -Math.PI / 2 - (Math.PI * weight[0]) / sum;
		const ends = groups.map((ks, i) => {
			const a1 = a0 + (2 * Math.PI * weight[i]) / sum;
			const g = wedge(a0, a1);
			const mid = (a0 + a1) / 2;
			a0 = a1;
			if (!solo[i]) return fan(ks, [0, 0], mid, g, r0);
			const k = ks[0];
			const c = nearest(k, g, r0, plan(k, g, r0), 1, true);
			spots.set(k, c.spot);
			const [ex, ey] = c.strand.E;
			const A: Point = [ex - c.strand.dx * lead(k), ey];
			const t = Math.atan2(A[1], A[0]);
			starts.set(k, { points: [[(R / 2) * Math.cos(t), (R / 2) * Math.sin(t)], A, c.strand.edge], bends: [0, CORNER + lineWidth(k), 0] });
			return Math.max(far(c.box), layOpen(k, g, c));
		});
		const clamp = (f: number) => Math.max(0.6, Math.min(1.6, f));
		for (const [k, v] of measured) est.set(k, W(k) * clamp(v / W(k)));
		const mean = Math.sqrt(ends.reduce((t, e) => t + e * e, 0) / ends.length);
		weight = ends.map((e, i) => weight[i] * clamp((e * e) / (mean * mean)));
		const cap = 0.45 * weight.reduce((t, w) => t + w, 0);
		weight = weight.map((w) => Math.min(w, cap));
	};
	for (let i = 0; i < PASSES; i++) pass();

	const routes = new Map<Node, ArrowRoute>();
	for (const f of fans) {
		const u: Point = [Math.cos(f.phi), Math.sin(f.phi)];
		const nrm: Point = [-u[1], u[0]];
		const byRho = (bs: Band[]) => [...bs].sort((p, q) => p.rho - q.rho);
		const order = [
			...byRho(f.lo).map((band) => ({ band, s: -1, strands: [...band.strands].reverse() })),
			...byRho(f.hi)
				.reverse()
				.map((band) => ({ band, s: 1, strands: band.strands })),
		];
		let o = -width(order.flatMap((x) => x.strands.map((y) => y.node))) / 2;
		for (const { band, s, strands } of order) {
			const wg = width(strands.map((x) => x.node));
			const og = o + wg / 2;
			const S: Point = [f.O[0] + og * nrm[0], f.O[1] + og * nrm[1]];
			const su = S[0] * u[0] + S[1] * u[1];
			const t = -su + Math.sqrt(Math.max(0, su * su - (S[0] ** 2 + S[1] ** 2) + band.rho ** 2));
			const K: Point = [S[0] + t * u[0], S[1] + t * u[1]];
			const tk = Math.atan2(K[1], K[0]);
			const angles = strands.map((x) => tk + angleDiff(Math.atan2(x.E[1], x.E[0]), tk));
			const reachT = (s > 0 ? Math.max(...angles) : Math.min(...angles)) + (s * 400) / band.rho;
			const steps = Math.max(1, Math.ceil(Math.abs(reachT - tk) / 0.05));
			const arc: Point[] = Array.from({ length: steps }, (_, i) => {
				const a = tk + ((reachT - tk) * (i + 1)) / steps;
				return [band.rho * Math.cos(a), band.rho * Math.sin(a)];
			});
			const centre: ArrowRoute = { points: [S, K, ...arc], bends: [0, CORNER + wg / 2, ...arc.map(() => band.rho)] };
			let oi = -wg / 2;
			for (const x of strands) {
				const lw = lineWidth(x.node);
				const r = offsetRoute(centre, oi + lw / 2);
				oi += lw;
				routes.set(x.node, leave(r.points, r.bends, x.E, x.edge, x.dx, x.rule, lead(x.node), lw, 1));
			}
			o += wg;
		}
	}
	for (const [k, r] of starts) routes.set(k, r);

	const shiftOf = new Map<Node, Shift>([[root, SAME]]);
	for (const [n, s] of spots) {
		const X = cx + s.x;
		const Y = cy + s.y;
		const b = blockOf(n);
		for (const [d, [px, py]] of b.at) {
			const S: Shift = { m: s.m, dx: X + s.m * px - s.m * d.x, dy: Y + py - d.y };
			shiftOf.set(d, S);
			const rigid: Shift = { m: 1, dx: X + s.m * px - d.x, dy: S.dy };
			for (const k of [...(contents.hungUnderRuler.get(d) ?? []), ...(contents.panelContents.get(d) ?? [])]) shiftOf.set(k, rigid);
		}
		for (const [t, r] of b.routes) routes.set(t, { points: r.points.map(([x, y]) => [s.x + s.m * x, s.y + y]), bends: r.bends });
	}
	const finalRoute = new Map<Node, ArrowRoute>();
	for (const a of arrows.arrows) {
		const t = a.target;
		const r = routes.get(t);
		if (r) finalRoute.set(t, { points: r.points.map(([x, y]) => [x + cx, y + cy]), bends: r.bends });
		else {
			const o = oldRoute.get(t)!;
			finalRoute.set(t, { points: o.points.map((q) => at(shiftOf.get(t) ?? SAME, q)), bends: o.bends });
		}
	}
	for (const n of tree.nodes) {
		const s = shiftOf.get(n);
		if (s) [n.x, n.y] = at(s, [n.x, n.y]);
	}
	for (const n of hidden) [n.x, n.y] = [cx, cy];

	const labelShift = (n: Node) => shiftOf.get(n) ?? SAME;
	const nowhere: Box = { x0: cx, x1: cx, y0: cy, y1: cy };
	const drawn = (r: ArrowRoute) => (inward ? { points: [...r.points].reverse(), bends: [...r.bends].reverse() } : r);
	const routeOf = (a: { target: Node }) => finalRoute.get(a.target)!;
	return {
		arrowOutline: new Map(arrows.arrows.map((a) => [a, new Path2D(arrowOutlinePath(drawn(routeOf(a)), lineWidth(a.target), a.made))])),
		arrowCentreLine: new Map(arrows.arrows.map((a) => [a, new Path2D(centreLinePath(routeOf(a)))])),
		arrowBox: new Map(arrows.arrows.map((a) => [a, boxAround(routeOf(a).points, lineWidth(a.target) + headWidth(lineWidth(a.target)))])),
		routeOf: (n: Node) => finalRoute.get(n)!,
		stepLabelX: (n: Node) => at(labelShift(n), [label.get(n)!.x, 0])[0],
		lastLegY: (n: Node) => (legY.get(n) ?? n.y) + labelShift(n).dy,
		stepLabelLines: (n: Node) => (hidden.has(n) ? [] : label.get(n)!.lines.map((l) => ({ ...l, y: l.y + labelShift(n).dy }))),
		stepLabelBox: (n: Node) => (hidden.has(n) ? nowhere : boxAt(labelShift(n), label.get(n)!.box)),
		cardChainOf: (n: Node): CardChainPlacement => {
			const c = chain.get(n)!;
			if (hidden.has(n)) return { ...c, strip: null, area: nowhere };
			const s = labelShift(n);
			const w = labels.cardChainWidth(n);
			return { ...c, left: s.m === 1 ? c.left + s.dx : -(c.left + w) + s.dx, top: c.top + s.dy, area: boxAt(s, c.area) };
		},
	};
};
