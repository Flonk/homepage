import { CORNER, headWidth, type Node } from '../client/base';
import type { ProductTree, NodeSizes, StepLabelSizes, RulerAndPanelContents, ArrowPaths, StepLabelPlacement, CheesePanels, ArrowRoute, Box, Point, CardChainPlacement } from './types';
import { arrowOutlinePath, centreLinePath, offsetRoute } from './arrowShape';
import { toolbarHeight } from '../toolbar';
import { type Shift, SAME, at, boxAt, union, boxAround } from './polarGeom';
import { FROZEN } from './fishboneCuts';
import { DISC } from './cheeseTree';

const G = 16;
const SMALL = 60;
const SHARE = 0.03;
const BULGE = 0.2;
const SPREAD = 0.3;
const CHEESE = ['rennetCurd', 'lacticCheese', 'plantCheese'];
const WHOLE_CHEESE = false;
const AXES: [Point, Point][] = [
	[[1, 0], [0, -1]],
	[[0, -1], [-1, 0]],
	[[-1, 0], [0, 1]],
	[[0, 1], [1, 0]],
];
const MQ = [1, -1, -1, 1];

interface FishboneInputs {
	tree: ProductTree;
	sizes: NodeSizes;
	labels: StepLabelSizes;
	contents: RulerAndPanelContents;
	arrows: ArrowPaths;
	placed: StepLabelPlacement;
	panels: CheesePanels;
	inward?: boolean;
}

type LBox = { u0: number; u1: number; v0: number; v1: number };
type Item = { n: Node; src: Node | null; station: boolean; lw: number; kids: Node[] };
type Spot = { it: Item; m: number; tip: Point; side: number; foot: LBox; port: number; ru: number; uLeft: number; exit?: ArrowRoute; turn?: number };

export const arrangeFishbone = ({ tree, sizes, labels, contents, arrows, placed, panels, inward }: FishboneInputs) => {
	const { root, childrenOf } = tree;
	const { lineWidth, milkRadius: R0 } = sizes;
	const cx = root.x;
	const cy = root.y;

	const hidden = new Set<Node>();
	const offspring = (k: Node) => [...childrenOf(k), ...(contents.busUnder.get(k) ?? [])];
	const lanesOf = (k: Node): Node[] => {
		if (!k.hub) return [k];
		hidden.add(k);
		return offspring(k).flatMap(lanesOf);
	};
	const rigidKids = (n: Node) => [...(contents.panelContents.get(n) ?? []), ...(contents.hungUnderRuler.get(n) ?? [])];
	const kidsOf = (n: Node) => [...new Set([...offspring(n), ...rigidKids(n)])];
	const unders = new Map<Node, Node[]>();
	const under = (n: Node): Node[] => {
		let u = unders.get(n);
		if (!u) unders.set(n, (u = [n, ...kidsOf(n).flatMap(under)]));
		return u;
	};
	const stationNodes = (n: Node) => [n, ...rigidKids(n).flatMap(under)];

	const route = new Map<Node, ArrowRoute>(arrows.arrows.map((a) => [a.target, arrows.routeOf(a.target)]));
	const labelled = new Set(labels.nodesWithStepLabel);
	const chained = new Set(labels.nodesWithCardChain);
	const label = new Map(labels.nodesWithStepLabel.map((n) => [n, { x: placed.stepLabelX(n), lines: placed.stepLabelLines(n), box: placed.stepLabelBox(n) }]));
	const chain = new Map(labels.nodesWithCardChain.map((n) => [n, placed.cardChainOf(n)]));
	const legY = new Map(tree.nodes.map((n) => [n, placed.lastLegY(n)]));
	const tipOf = (k: Node): Point => (contents.busAbove(k) || !route.has(k) ? [k.x - k.w / 2, k.y] : route.get(k)!.points.at(-1)!);

	const settle = (n: Node, s: Shift, nodes: Set<Node>, out: Map<Node, Shift>) => {
		out.set(n, s);
		for (const k of kidsOf(n)) {
			if (!nodes.has(k)) continue;
			const rigid = contents.panelContaining(k) === n || contents.rulerAbove(k) === n;
			const [nx] = at(s, [n.x, n.y]);
			settle(k, rigid ? { m: 1, dx: nx - n.x, dy: s.dy } : s, nodes, out);
		}
	};
	const shiftsAt = (k: Node, nodes: Set<Node>, m: number, [wx, wy]: Point) => {
		const [tx, ty] = tipOf(k);
		const out = new Map<Node, Shift>();
		settle(k, { m, dx: wx - m * tx, dy: wy - ty }, nodes, out);
		return out;
	};
	const pill = (n: Node): Box => ({ x0: n.x - n.w / 2, x1: n.x + n.w / 2, y0: n.y - n.h / 2 - toolbarHeight(n), y1: n.y + n.h / 2 });
	const boxesOf = (k: Node, nodes: Set<Node>, sh: Map<Node, Shift>): Box[] => {
		const out: Box[] = [];
		for (const n of nodes) {
			const s = sh.get(n)!;
			if (n.w) out.push(boxAt(s, pill(n)));
			if (labelled.has(n) && !hidden.has(n)) out.push(boxAt(s, label.get(n)!.box));
			if (chained.has(n)) out.push(boxAt(s, chain.get(n)!.area));
			if (panels.panels.has(n)) {
				const [nx] = at(s, [n.x, n.y]);
				out.push(boxAt({ m: 1, dx: nx - n.x, dy: s.dy }, panels.panelBox(n)));
			}
			if (n !== k && route.has(n)) out.push(boxAround(route.get(n)!.points.map((p) => at(s, p)), lineWidth(n)));
		}
		out.push(boxAround([[0, 0]], lineWidth(k)));
		return out;
	};
	const setOf = new Map<string, Set<Node>>();
	const nodesOf = (it: Item) => {
		const key = `${it.n.id}|${it.station}`;
		let s = setOf.get(key);
		if (!s) setOf.set(key, (s = new Set(it.station ? stationNodes(it.n) : under(it.n))));
		return s;
	};
	const boxMemo = new Map<string, Box>();
	const boxOf = (it: Item, m: number) => {
		const key = `${it.n.id}|${m}|${it.station}`;
		let b = boxMemo.get(key);
		if (!b) {
			const ns = nodesOf(it);
			boxMemo.set(key, (b = union(boxesOf(it.n, ns, shiftsAt(it.n, ns, m, [0, 0])))));
		}
		return b;
	};
	const toL = (q: number, [x, y]: Point): Point => {
		const [U, V] = AXES[q];
		return [x * U[0] + y * U[1], x * V[0] + y * V[1]];
	};
	const toW = (q: number, [u, v]: Point): Point => {
		const [U, V] = AXES[q];
		return [cx + u * U[0] + v * V[0], cy + u * U[1] + v * V[1]];
	};
	const lbox = (q: number, b: Box): LBox => {
		const [ua, va] = toL(q, [b.x0, b.y0]);
		const [ub, vb] = toL(q, [b.x1, b.y1]);
		return { u0: Math.min(ua, ub), u1: Math.max(ua, ub), v0: Math.min(va, vb), v1: Math.max(va, vb) };
	};
	const pad = (lw: number) => lw + G;

	const count = (n: Node) => under(n).filter((k) => route.has(k)).length;
	const areaOf = (n: Node) => {
		const b = boxOf({ n, src: null, station: false, lw: 0, kids: [] }, 1);
		return (b.x1 - b.x0) * (b.y1 - b.y0);
	};
	const rootLanes = offspring(root).flatMap(lanesOf);
	const leafArea = (n: Node): number => (n.w ? n.w * n.h * 4 : 0) + kidsOf(n).reduce((t, k) => t + leafArea(k), 0);
	const TOT = rootLanes.reduce((t, k) => t + leafArea(k), 0);
	const isBlock = (n: Node, ks: Node[]) => {
		if (WHOLE_CHEESE && CHEESE.includes(n.id)) return true;
		if (!ks.length) return true;
		return count(n) <= SMALL || areaOf(n) <= SHARE * TOT;
	};
	const itemsOf = (n: Node, src: Node | null): Item[] => {
		const own = new Set(stationNodes(n));
		const ks = offspring(n)
			.flatMap(lanesOf)
			.filter((k) => !own.has(k));
		if (isBlock(n, ks)) return [{ n, src, station: false, lw: lineWidth(n), kids: [] }];
		return [{ n, src, station: true, lw: lineWidth(n), kids: ks }, ...ks.flatMap((k) => itemsOf(k, n))];
	};
	const laneItems = rootLanes.map((k) => itemsOf(k, null));

	const fill = (Q: Item[], q: number, R: number, final: boolean) => {
		const pos = new Map<Node, number>(Q.map((it, i) => [it.n, i]));
		const srcPos = (it: Item) => (it.src ? pos.get(it.src)! : -1);
		const topAt = (i: number) => {
			let t = -R0;
			for (let j = i; j < Q.length; j++) if (srcPos(Q[j]) < i) t += Q[j].lw;
			return t;
		};
		const chord = (xa: number, xb: number) => {
			const xf = Math.max(Math.abs(xa), Math.abs(xb)) - BULGE * Math.min(xb - xa, 400);
			return xf >= R ? -Infinity : Math.sqrt(R * R - xf * xf);
		};
		const dims = (it: Item, m: number) => {
			const b = lbox(q, boxOf(it, m));
			return q % 2 && !it.station ? { ...b, v0: b.v0 - pad(it.lw) } : b;
		};
		const mOf = (side: number) => (q % 2 ? MQ[q] : side ? MQ[q] : -MQ[q]);
		const spots: Spot[] = [];
		const order: Item[] = [];
		let x = R0 + G;
		let ext = 0;
		const reach = (f: LBox) => (ext = Math.max(ext, Math.hypot(Math.max(Math.abs(f.u0), Math.abs(f.u1)), Math.max(Math.abs(f.v0), Math.abs(f.v1)))));
		let i = 0;
		while (i < Q.length) {
			const it = Q[i];
			if (it.station) {
				const m = MQ[q];
				const b = dims(it, m);
				const outW = it.kids.reduce((t, k) => t + lineWidth(k), 0);
				const top = topAt(i);
				const r = CORNER + it.lw / 2;
				let tip: Point;
				if (q % 2 === 0) {
					const uTurn = x + r;
					const u0 = uTurn + it.lw / 2 + G;
					tip = [u0 - b.u0, top + CORNER + G + outW + 2 * CORNER - b.v0];
				} else tip = [Math.max(x - b.u0, x + r), top + CORNER + G + outW + 2 * CORNER - b.v0];
				const foot = { u0: tip[0] + b.u0, u1: tip[0] + b.u1, v0: tip[1] + b.v0, v1: tip[1] + b.v1 };
				const uD = foot.u1 + G + outW / 2 + CORNER;
				x = uD + outW / 2 + CORNER + G;
				reach({ ...foot, u0: Math.min(foot.u0, x) });
				if (ext > R && !final) return null;
				spots.push({ it, m, tip, side: 1, foot, port: 0, ru: q % 2 === 0 ? x : tip[0], uLeft: uD, turn: q % 2 === 0 ? tip[0] - b.u0 - it.lw / 2 - G : tip[0] });
				order.push(it);
				i++;
				continue;
			}
			const base = topAt(i) + CORNER + G;
			const mine: { it: Item; side: number; y: number; d: LBox }[] = [];
			const tops = [base, base];
			const wm = [0, 0];
			for (; i < Q.length && !Q[i].station; i++) {
				const b = Q[i];
				const rib = mine.reduce((t, mm) => t + mm.it.lw, b.lw);
				const sides = q % 2 === 0 && b.n.id === DISC ? [1] : tops[0] <= tops[1] ? [0, 1] : [1, 0];
				let done = false;
				for (const s of sides) {
					const d = dims(b, mOf(s));
					const w = d.u1 - d.u0;
					const h = d.v1 - d.v0;
					const wl = s === 0 ? Math.max(wm[0], w) : wm[0];
					const wr = s === 1 ? Math.max(wm[1], w) : wm[1];
					const H = chord(x, x + Math.max(wl ? wl + G : 0, CORNER) + rib + G + wr);
					if (tops[s] + h <= H && tops[1 - s] - G <= H) {
						mine.push({ it: b, side: s, y: tops[s], d });
						tops[s] += h + G;
						wm[s] = Math.max(wm[s], w);
						done = true;
						break;
					}
				}
				if (!done) break;
			}
			if (!mine.length) return null;
			const uLeft = x + Math.max(wm[0] ? wm[0] + G : 0, CORNER);
			const ports = mine.map((mm) => {
				const d = mm.d;
				const foot = mm.side === 0 ? { u0: uLeft - G - (d.u1 - d.u0), u1: uLeft - G, v0: mm.y, v1: mm.y + d.v1 - d.v0 } : { u0: 0, u1: 0, v0: mm.y, v1: mm.y + d.v1 - d.v0 };
				const tipV = mm.y - d.v0;
				const port = q % 2 ? mm.y + pad(mm.it.lw) / 2 : tipV;
				return { ...mm, foot, tipV, port };
			});
			const col = [...ports.filter((p) => p.side === 0).sort((a, b) => a.port - b.port), ...ports.filter((p) => p.side === 1).sort((a, b) => b.port - a.port)];
			const W = col.reduce((t, p) => t + p.it.lw, 0);
			let ru = uLeft;
			for (const p of col) {
				const r = ru + p.it.lw / 2;
				ru += p.it.lw;
				if (p.side === 1) p.foot = { ...p.foot, u0: uLeft + W + G, u1: uLeft + W + G + (p.d.u1 - p.d.u0) };
				const tip: Point = [p.foot.u0 - p.d.u0, p.tipV];
				reach(p.foot);
				spots.push({ it: p.it, m: mOf(p.side), tip, side: p.side, foot: p.foot, port: p.port, ru: r, uLeft });
				order.push(p.it);
			}
			x = (wm[1] ? uLeft + W + G + wm[1] : uLeft + W) + G;
			if (ext > R && !final) return null;
		}
		return { spots, order, ext };
	};

	const minR = (Q: Item[], q: number) => {
		let lo = R0 + 100;
		let hi = 80000;
		if (!fill(Q, q, hi, false)) return hi;
		for (let k = 0; k < 16; k++) {
			const mid = (lo + hi) / 2;
			if (fill(Q, q, mid, false)) hi = mid;
			else lo = mid;
		}
		return hi;
	};

	const groupOf = (who: number[]) => [0, 1, 2, 3].map((q) => laneItems.filter((_, i) => who[i] === q).flat());
	const cost = (who: number[]) => {
		const rs = groupOf(who).map((Q, q) => (Q.length ? minR(Q, q) : R0));
		return Math.max(...rs) + SPREAD * (Math.max(...rs) - Math.min(...rs));
	};
	const key = rootLanes.map((k) => k.id).join(',');
	let who: number[];
	if (FROZEN[key]) who = FROZEN[key];
	else {
		const area = laneItems.map((its) => its.reduce((t, it) => t + ((b) => (b.x1 - b.x0) * (b.y1 - b.y0))(boxOf(it, 1)), 0));
		const load = [0, 0, 0, 0];
		who = rootLanes.map(() => 0);
		for (const i of rootLanes.map((_, i) => i).sort((a, b) => area[b] - area[a])) {
			const q = load.indexOf(Math.min(...load));
			who[i] = q;
			load[q] += area[i];
		}
		let best = cost(who);
		for (let pass = 0; pass < 3; pass++) {
			let better = false;
			for (let i = 0; i < who.length; i++)
				for (let q = 0; q < 4; q++) {
					if (q === who[i]) continue;
					const was = who[i];
					who[i] = q;
					const c = cost(who);
					if (c < best - 1) {
						best = c;
						better = true;
					} else who[i] = was;
				}
			if (!better) break;
		}
	}

	const routes = new Map<Node, ArrowRoute>();
	const shiftOf = new Map<Node, Shift>([[root, SAME]]);
	groupOf(who).forEach((Q, q) => {
		if (!Q.length) return;

		const got = fill(Q, q, minR(Q, q), true)!;
		const { spots, order } = got;
		const pos = new Map<Node, number>(order.map((it, i) => [it.n, i]));
		const srcPos = (it: Item) => (it.src ? pos.get(it.src)! : -1);
		const vOf = new Map<Node, number>();
		order.forEach((it, i) => {
			let t = -R0;
			for (let j = i + 1; j < order.length; j++) if (srcPos(order[j]) < i) t += order[j].lw;
			vOf.set(it.n, t + it.lw / 2);
		});
		const exitOf = new Map<Node, ArrowRoute>();
		for (const s of spots) {
			const ns = nodesOf(s.it);
			const sh = shiftsAt(s.it.n, ns, s.m, toW(q, s.tip));
			for (const [n, t] of sh) shiftOf.set(n, t);
			if (!s.it.station) continue;
			const n = s.it.n;
			const ks = s.it.kids;
			const outW = ks.reduce((t, k) => t + lineWidth(k), 0);
			const vs = ks.map((k) => vOf.get(k)!);
			const vMid = (Math.max(...ks.map((k, i) => vs[i] + lineWidth(k) / 2)) + Math.min(...ks.map((k, i) => vs[i] - lineWidth(k) / 2))) / 2;
			const E = toL(q, ((p: Point): Point => [p[0] - cx, p[1] - cy])(at(sh.get(n)!, [n.x + n.w / 2 - 1, n.y])));
			const r = CORNER + outW / 2;
			const uD = s.uLeft;
			const pts: Point[] =
				q % 2 === 0
					? [E, [uD, E[1]], [uD, vMid], [uD + r + 1, vMid]]
					: [E, [E[0], s.foot.v1 + G + r], [uD, s.foot.v1 + G + r], [uD, vMid], [uD + r + 1, vMid]];
			const centre: ArrowRoute = { points: pts, bends: pts.map((_, i) => (i === 0 || i === pts.length - 1 ? 0 : r)) };
			exitOf.set(n, centre);
		}
		const sign = (c: ArrowRoute) => {
			const a = offsetRoute(c, 1).points.at(-1)!;
			return a[1] - c.points.at(-1)![1] > 0 ? 1 : -1;
		};
		for (const s of spots) {
			const it = s.it;
			const v = vOf.get(it.n)!;
			const lw = it.lw;
			let pts: Point[];
			let bends: number[];
			if (it.src) {
				const c = exitOf.get(it.src)!;
				const o = offsetRoute(c, sign(c) * (v - c.points.at(-1)![1]));
				pts = o.points.slice(0, -1);
				bends = o.bends.slice(0, -1);
			} else {
				pts = [[Math.sqrt(Math.max(0, R0 * R0 - v * v)) - 1, v]];
				bends = [0];
			}
			const p = CORNER + lw / 2;
			if (it.station) {
				if (q % 2 === 0) {
					const ut = s.turn!;
					pts.push([ut, v], [ut, s.tip[1]], s.tip);
					bends.push(p, p, 0);
				} else {
					pts.push([s.tip[0], v], s.tip);
					bends.push(p, 0);
				}
			} else {
				pts.push([s.ru, v]);
				bends.push(CORNER + (s.ru - s.uLeft));
				if (q % 2 === 0) {
					pts.push([s.ru, s.tip[1]], s.tip);
					bends.push(p, 0);
				} else {
					pts.push([s.ru, s.port], [s.tip[0], s.port], s.tip);
					bends.push(p, p, 0);
				}
			}
			routes.set(it.n, { points: pts.map((pt) => toW(q, pt)), bends });
		}
	});

	for (const a of arrows.arrows) {
		const t = a.target;
		if (routes.has(t)) continue;
		const o = route.get(t)!;
		routes.set(t, { points: o.points.map((pt) => at(shiftOf.get(t) ?? SAME, pt)), bends: o.bends });
	}
	for (const n of tree.nodes) {
		const s = shiftOf.get(n);
		if (s) [n.x, n.y] = at(s, [n.x, n.y]);
	}
	for (const n of hidden) [n.x, n.y] = [cx, cy];

	const labelShift = (n: Node) => shiftOf.get(n) ?? SAME;
	const nowhere: Box = { x0: cx, x1: cx, y0: cy, y1: cy };
	const drawn = (r: ArrowRoute) => (inward ? { points: [...r.points].reverse(), bends: [...r.bends].reverse() } : r);
	const routeOf = (a: { target: Node }) => routes.get(a.target)!;
	return {
		arrowOutline: new Map(arrows.arrows.map((a) => [a, new Path2D(arrowOutlinePath(drawn(routeOf(a)), lineWidth(a.target), a.made))])),
		arrowCentreLine: new Map(arrows.arrows.map((a) => [a, new Path2D(centreLinePath(routeOf(a)))])),
		arrowBox: new Map(arrows.arrows.map((a) => [a, boxAround(routeOf(a).points, lineWidth(a.target) + headWidth(lineWidth(a.target)))])),
		routeOf: (n: Node) => routes.get(n)!,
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
