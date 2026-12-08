import { CORNER, headWidth, type Node, type Arrow } from '../client/base';
import type { ProductTree, NodeSizes, StepLabelSizes, RulerAndPanelContents, ArrowPaths, StepLabelPlacement, CheesePanels, ArrowRoute, Box, Point, CardChainPlacement } from './types';
import { arrowOutlinePath, centreLinePath } from './arrowShape';
import { upright } from '../render/Processing';

const UP_LEFT = ['rennetCurd', 'sweetWhey', 'plantCheese', 'lacticCheese', 'byaslag', 'eezgii', 'choormog', 'kumis', 'mursik', 'dadiah'];
const SPINE = ['homogenised', 'pasteurised'];
const STACK_GAP = 60;
const SPINE_RUN = 1.6;
const CLEAR = 16;
const FILL = 0.6;
const TALL = 1.4;

type Shift = { m: number; dx: number; dy: number };
const SAME: Shift = { m: 1, dx: 0, dy: 0 };
const at = (t: Shift, [x, y]: Point): Point => [t.m * x + t.dx, y + t.dy];
const compose = (o: Shift, s: Shift): Shift => ({ m: o.m * s.m, dx: o.m * s.dx + o.dx, dy: o.dy + s.dy });
const boxAt = (t: Shift, b: Box): Box => {
	const [xa] = at(t, [b.x0, 0]);
	const [xb] = at(t, [b.x1, 0]);
	return { ...b, x0: Math.min(xa, xb), x1: Math.max(xa, xb), y0: b.y0 + t.dy, y1: b.y1 + t.dy };
};
const union = (boxes: Box[]): Box => ({
	x0: Math.min(...boxes.map((b) => b.x0)),
	x1: Math.max(...boxes.map((b) => b.x1)),
	y0: Math.min(...boxes.map((b) => b.y0)),
	y1: Math.max(...boxes.map((b) => b.y1)),
});
const boxAround = (points: Point[], pad: number): Box => ({
	x0: Math.min(...points.map(([x]) => x)) - pad,
	x1: Math.max(...points.map(([x]) => x)) + pad,
	y0: Math.min(...points.map(([, y]) => y)) - pad,
	y1: Math.max(...points.map(([, y]) => y)) + pad,
});

interface ArrangeInputs {
	tree: ProductTree;
	sizes: NodeSizes;
	labels: StepLabelSizes;
	contents: RulerAndPanelContents;
	arrows: ArrowPaths;
	placed: StepLabelPlacement;
	panels: CheesePanels;
	inward?: boolean;
}

type Lane = { node: Node; entry: Point; width: number };
type Piece = { root: Node; shift: Shift; nodes: Set<Node>; box: Box; lanes: Lane[]; block?: Fan };
type Fan = {
	kind: 'side' | 'down';
	ox: number;
	oy: number;
	sx: number;
	sy: number;
	inner: number;
	room: number;
	outer: number;
	pieces: Piece[];
	floor: number;
	route: Map<Node, ArrowRoute>;
};

export const arrangeQuarters = ({ tree, sizes, labels, contents, arrows, placed, panels, inward }: ArrangeInputs) => {
	const { root, childrenOf, isOrLeadsTo, byId } = tree;
	const { lineWidth, milkRadius: R, arrowheadLength } = sizes;
	const homo = byId.get(SPINE[0]);
	const past = byId.get(SPINE[1]);
	if (!homo || !past || tree.parent.get(past) !== homo || tree.parent.get(homo) !== root) return null;

	const kidsOf = (n: Node) => [
		...new Set([...childrenOf(n), ...(contents.panelContents.get(n) ?? []), ...(contents.hungUnderRuler.get(n) ?? []), ...(contents.busUnder.get(n) ?? [])]),
	];
	const under = (n: Node): Node[] => [n, ...kidsOf(n).flatMap(under)];

	const route = new Map<Node, ArrowRoute>(arrows.arrows.map((a) => [a.target, arrows.routeOf(a.target)]));
	const labelled = new Set(labels.nodesWithStepLabel);
	const chained = new Set(labels.nodesWithCardChain);
	const label = new Map(labels.nodesWithStepLabel.map((n) => [n, { x: placed.stepLabelX(n), lines: placed.stepLabelLines(n), box: placed.stepLabelBox(n) }]));
	const chain = new Map(labels.nodesWithCardChain.map((n) => [n, placed.cardChainOf(n)]));
	const legY = new Map(tree.nodes.map((n) => [n, placed.lastLegY(n)]));

	const offspring = (k: Node) => [...childrenOf(k), ...(contents.busUnder.get(k) ?? [])];
	const hidden = new Set<Node>();
	const lanesOf = (k: Node): Node[] => {
		if (!k.hub) return [k];
		hidden.add(k);
		return offspring(k).flatMap(lanesOf);
	};
	const laneOf = (k: Node): Lane => ({ node: k, entry: contents.busAbove(k) ? [k.x - k.w / 2, k.y] : route.get(k)!.points.at(-1)!, width: lineWidth(k) });
	const ownBoxes = (n: Node): Box[] => [
		...(n.w ? [{ x0: n.x - n.w / 2, x1: n.x + n.w / 2, y0: n.y - n.h / 2, y1: n.y + n.h / 2 }] : []),
		...(labelled.has(n) ? [label.get(n)!.box] : []),
		...(chained.has(n) ? [chain.get(n)!.area] : []),
		...(panels.panels.has(n) ? [panels.panelBox(n)] : []),
	];

	const makePiece = (k: Node): Piece => {
		const nodes = new Set(under(k));
		const lane = laneOf(k);
		const boxes: Box[] = [boxAround([lane.entry], lane.width)];
		for (const n of nodes) {
			boxes.push(...ownBoxes(n));
			if (n !== k && route.has(n)) boxes.push(boxAround(route.get(n)!.points, lineWidth(n)));
		}
		return { root: k, shift: { ...SAME }, nodes, box: union(boxes), lanes: [lane] };
	};

	const toC = (f: Fan, [x, y]: Point): Point => [f.sx * (x - f.ox), f.sy * (f.oy - y)];
	const fromC = (f: Fan, [u, v]: Point): Point => [f.ox + f.sx * u, f.oy - f.sy * v];
	const cBox = (f: Fan, b: Box) => {
		const [ua, va] = toC(f, [b.x0, b.y0]);
		const [ub, vb] = toC(f, [b.x1, b.y1]);
		return { u0: Math.min(ua, ub), u1: Math.max(ua, ub), v0: Math.min(va, vb), v1: Math.max(va, vb) };
	};
	const lanes = (f: Fan) => f.pieces.flatMap((p) => p.lanes.map((l) => ({ ...l, p })));
	const width = (f: Fan) => lanes(f).reduce((s, l) => s + l.width, 0);
	const vTurn = (f: Fan) => width(f) / 2 + CORNER;

	const ch = new Map<Node, number>();
	const gu = new Map<Node, number>();
	const rPeel = new Map<Node, number>();
	const rUp = new Map<Node, number>();
	const outerOf = (f: Fan) => Math.max(f.room, f.kind === 'side' ? R + CORNER + width(f) : f.inner + width(f));

	const shelve = (f: Fan, round: boolean) => {
		if (!f.pieces.length) return;
		const uStart = outerOf(f) + 2 * CLEAR;
		const size = (p: Piece) => {
			const b = cBox(f, boxAt(p.shift, p.box));
			return { w: b.u1 - b.u0, h: b.v1 - b.v0 };
		};
		const laneW = (p: Piece) => p.lanes.reduce((t, l) => t + l.width, 0);
		const gapOf = (p: Piece) => laneW(p) + 2 * CLEAR + CORNER;
		const takeOf = (p: Piece) => gapOf(p) + size(p).w + 2 * CLEAR;
		const liftOf = (ps: Piece[]) => ps.reduce((t, p) => t + laneW(p), 0) + 2 * CORNER + Math.max(...ps.map(laneW)) + 3 * CLEAR;
		const used = f.pieces.reduce((t, p) => t + takeOf(p) * (size(p).h + liftOf([p]) + STACK_GAP), 0);
		const widest = Math.max(...f.pieces.map(takeOf));
		let availAt = (_v: number, _h: number) => Math.max(widest, Math.sqrt(used) * 1.15);
		if (round) {
			const need = used / FILL;
			const dyOf = (v: number) => Math.abs(fromC(f, [0, v])[1] - root.y);
			const room = (rq: number) => {
				let t = 0;
				const step = Math.max(1, (rq - dyOf(f.floor)) / 300);
				for (let v = f.floor; dyOf(v) < rq; v += step) t += Math.max(0, Math.sqrt(rq * rq - dyOf(v) ** 2) - uStart) * step;
				return t;
			};
			let lo = dyOf(f.floor) + 1;
			let hi = lo + uStart + Math.sqrt(need);
			while (room(hi) < need) hi *= 1.5;
			for (let i = 0; i < 40; i++) {
				const mid = (lo + hi) / 2;
				if (room(mid) < need) lo = mid;
				else hi = mid;
			}
			const rq = hi;
			availAt = (v, h) => Math.sqrt(Math.max(0, rq * rq - dyOf(v + h / 2) ** 2)) - uStart;
		}
		const entryV = (p: Piece, l: Lane) => toC(f, at(p.shift, l.entry))[1];
		const todo = [...f.pieces].sort((a, b) => size(b).h - size(a).h);
		let v = f.floor;
		while (todo.length) {
			const avail = availAt(v, size(todo[0]).h);
			const row: Piece[] = [];
			let taken = 0;
			for (let i = 0; i < todo.length; ) {
				const take = takeOf(todo[i]);
				if (row.length && taken + take > avail) {
					i++;
					continue;
				}
				row.push(todo[i]);
				taken += take;
				todo.splice(i, 1);
			}
			const lift = liftOf(row);
			let u = uStart;
			let tall = 0;
			const slots: Lane[] = [];
			for (const p of row) {
				const b = cBox(f, boxAt(p.shift, p.box));
				const g = gapOf(p);
				p.shift.dx += f.sx * (u + g - b.u0);
				p.shift.dy -= f.sy * (v + lift - b.v0);
				const ls = [...p.lanes].sort((a, z) => entryV(p, z) - entryV(p, a));
				let x = u + CLEAR;
				let acc = 0;
				for (const l of ls) {
					gu.set(l.node, x + l.width / 2);
					rUp.set(l.node, CORNER + acc + l.width / 2);
					x += l.width;
					acc += l.width;
				}
				slots.push(...ls);
				u += g + (b.u1 - b.u0) + 2 * CLEAR;
				tall = Math.max(tall, b.v1 - b.v0);
			}
			let c = v + CLEAR + slots.reduce((t, l) => t + l.width, 0);
			for (const l of slots) {
				ch.set(l.node, c - l.width / 2);
				c -= l.width;
			}
			let acc = 0;
			for (const l of [...slots].reverse()) {
				rPeel.set(l.node, CORNER + acc + l.width / 2);
				acc += l.width;
			}
			v += lift + tall + STACK_GAP;
		}
	};

	const stack = (f: Fan) => {
		let floor = f.floor;
		const leastEntry = (f.kind === 'side' ? vTurn(f) : 0) + CORNER + 4;
		for (const p of [...f.pieces].sort((a, b) => a.box.y0 - b.box.y0)) {
			const b = cBox(f, boxAt(p.shift, p.box));
			let lift = floor - b.v0;
			for (const l of p.lanes) lift = Math.max(lift, leastEntry + l.width - toC(f, at(p.shift, l.entry))[1]);
			p.shift.dy -= f.sy * lift;
			floor = b.v1 + lift + STACK_GAP;
		}
		return floor;
	};

	const lay = (f: Fan) => {
		const entryOf = (l: Lane & { p: Piece }) => toC(f, at(l.p.shift, l.entry));
		const peelAt = (l: Lane & { p: Piece }) => ch.get(l.node) ?? entryOf(l)[1];
		const byFar = lanes(f).sort((a, b) => peelAt(b) - peelAt(a));
		const W = width(f);
		const vc = vTurn(f);
		let gone = 0;
		const strand = new Map<Node, { u: number; v: number; r: number }>();
		for (const l of byFar) {
			const mid = gone + l.width / 2;
			if (f.kind === 'side') {
				const v = W / 2 - mid;
				const r = vc - v;
				strand.set(l.node, { u: R + r, v, r });
			} else strand.set(l.node, { u: f.inner + mid, v: -2, r: 0 });
			gone += l.width;
		}
		const outer = outerOf(f);
		f.outer = outer;
		for (const p of f.pieces) {
			if (p.lanes.every((l) => ch.has(l.node))) continue;
			const b = cBox(f, boxAt(p.shift, p.box));
			let push = outer + 3 * CLEAR - b.u0;
			for (const l of p.lanes) {
				const [ue] = toC(f, at(p.shift, l.entry));
				push = Math.max(push, strand.get(l.node)!.u + CORNER + l.width + arrowheadLength(l.node) + 8 - ue);
			}
			p.shift.dx += f.sx * push;
		}
		for (const l of lanes(f)) {
			const s = strand.get(l.node)!;
			const [ue, ve] = entryOf(l);
			const peel = CORNER + l.width / 2;
			const start: { points: Point[]; bends: number[] } =
				f.kind === 'side'
					? {
							points: [
								[Math.min(R, Math.sqrt(Math.max(0, R * R - s.v * s.v))) - 1, s.v],
								[s.u, s.v],
							],
							bends: [0, s.r],
						}
					: { points: [[s.u, s.v]], bends: [0] };
			const c: { points: Point[]; bends: number[] } = ch.has(l.node)
				? {
						points: [...start.points, [s.u, ch.get(l.node)!], [gu.get(l.node)!, ch.get(l.node)!], [gu.get(l.node)!, ve], [ue, ve]],
						bends: [...start.bends, rPeel.get(l.node)!, rUp.get(l.node)!, peel, 0],
					}
				: { points: [...start.points, [s.u, ve], [ue, ve]], bends: [...start.bends, peel, 0] };
			f.route.set(l.node, { points: c.points.map((q) => fromC(f, q)), bends: c.bends });
		}
	};

	const explodable = (p: Piece) => {
		const k = p.root;
		const h = p.box.y1 - p.box.y0;
		const w = p.box.x1 - p.box.x0;
		return !contents.panelContents.has(k) && !contents.hungUnderRuler.has(k) && offspring(k).length > 1 && h > TALL * w && h > 12 * k.h;
	};
	const build = (k: Node): Piece => {
		const p = makePiece(k);
		if (!explodable(p)) return p;
		const f: Fan = { kind: 'down', ox: k.x - k.w / 2 + CLEAR, oy: k.y + k.h / 2, sx: 1, sy: -1, inner: 0, room: 0, outer: 0, pieces: [], floor: 0, route: new Map() };
		f.pieces = offspring(k).flatMap(lanesOf).map(build);
		f.floor = width(f) + CORNER + 2 * CLEAR;
		shelve(f, false);
		lay(f);
		const boxes = [
			boxAround([p.lanes[0].entry], p.lanes[0].width),
			...ownBoxes(k),
			...f.pieces.map((q) => boxAt(q.shift, q.box)),
			...[...f.route].map(([n, r]) => boxAround(r.points, lineWidth(n))),
		];
		return { root: k, shift: { ...SAME }, nodes: new Set([k, ...f.pieces.flatMap((q) => [...q.nodes])]), box: union(boxes), lanes: p.lanes, block: f };
	};

	const fan = (kind: Fan['kind'], ox: number, oy: number, sx: number, sy: number, roots: Node[], anchor: Node, mirror: boolean): Fan => {
		const f: Fan = { kind, ox, oy, sx, sy, inner: 0, room: 0, outer: 0, pieces: [], floor: 0, route: new Map() };
		for (const k of roots.flatMap(lanesOf)) {
			const p = build(k);
			p.shift = mirror ? { m: -1, dx: ox + anchor.x, dy: 0 } : { m: 1, dx: ox - anchor.x, dy: 0 };
			f.pieces.push(p);
		}
		return f;
	};

	const milkRoots = childrenOf(root)
		.filter((k) => k !== homo)
		.flatMap(lanesOf);
	const goesLeft = (k: Node) => UP_LEFT.some((id) => isOrLeadsTo(k, id));
	const upLeft = fan('side', root.x, root.y, -1, 1, milkRoots.filter(goesLeft), root, true);
	const upRight = fan('side', root.x, root.y, 1, 1, milkRoots.filter((k) => !goesLeft(k)), root, false);
	for (const f of [upLeft, upRight]) {
		f.floor = vTurn(f) + width(f) + CORNER;
		shelve(f, true);
		lay(f);
	}

	const vertical = new Map<Node, CardChainPlacement>();
	const runOf = (n: Node) => {
		const c = chain.get(n);
		const strip = c?.strip ? upright(c.strip, c.font) : null;
		const tall = strip ? strip.h + 4 * c!.font : 0;
		return { strip, run: Math.max(SPINE_RUN * R, tall + arrowheadLength(n) + 2 * CLEAR) };
	};

	const homoKids = childrenOf(homo).filter((k) => k !== past);
	const homoRun = runOf(homo);
	const pastRun = runOf(past);
	const homoAt: Point = [root.x, root.y + R + homoRun.run + homo.h / 2];
	const homoBottom = homoAt[1] + homo.h / 2;
	const homoRight = fan('down', homoAt[0], homoBottom, 1, -1, homoKids, homo, false);
	const homoW = lineWidth(past) + width(homoRight);
	homoRight.inner = -homoW / 2 + lineWidth(past);
	homoRight.floor = 0.3 * R;
	homoRight.room = -homoW / 2 + lineWidth(past) / 2 + Math.max(past.w / 2, (pastRun.strip?.w ?? 0) / 2);
	const homoRightEnd = homoRight.pieces.length ? homoBottom + stack(homoRight) - STACK_GAP : homoBottom;
	lay(homoRight);

	const pastAt: Point = [homoAt[0] - homoW / 2 + lineWidth(past) / 2, homoBottom + pastRun.run + past.h / 2];
	const pastBottom = pastAt[1] + past.h / 2;
	const kids = childrenOf(past).flatMap(lanesOf);
	const weight = (k: Node) => under(k).length;
	const total = kids.reduce((s, k) => s + weight(k), 0);
	let sofar = 0;
	const toLeft = new Set<Node>();
	for (const k of kids) {
		if (sofar < total / 2) toLeft.add(k);
		sofar += weight(k);
	}
	const downLeft = fan('down', pastAt[0], pastBottom, -1, -1, kids.filter((k) => toLeft.has(k)), past, true);
	const downRight = fan('down', pastAt[0], pastBottom, 1, -1, kids.filter((k) => !toLeft.has(k)), past, false);
	const pastW = width(downLeft) + width(downRight);
	downLeft.inner = pastW / 2 - width(downLeft);
	downRight.inner = -pastW / 2 + width(downLeft);
	downLeft.floor = Math.max(0.3 * R, pastW + CORNER);
	downRight.floor = Math.max(0.3 * R, pastW + CORNER, homoRightEnd + STACK_GAP - pastBottom);
	for (const f of [downLeft, downRight]) {
		shelve(f, true);
		lay(f);
	}

	const shiftOf = new Map<Node, Shift>([[root, SAME]]);
	const fanWorld = new Map<Fan, Shift>();
	const laneFan = new Map<Node, Fan>();
	const settleNodes = (n: Node, s: Shift, nodes: Set<Node>) => {
		shiftOf.set(n, s);
		for (const k of kidsOf(n)) {
			if (!nodes.has(k)) continue;
			const rigid = contents.panelContaining(k) === n || contents.rulerAbove(k) === n;
			const [nx] = at(s, [n.x, n.y]);
			settleNodes(k, rigid ? { m: 1, dx: nx - n.x, dy: s.dy } : s, nodes);
		}
	};
	const settleFan = (f: Fan, world: Shift) => {
		fanWorld.set(f, world);
		for (const p of f.pieces) {
			for (const l of p.lanes) laneFan.set(l.node, f);
			const s = compose(world, p.shift);
			if (p.block) {
				shiftOf.set(p.root, s);
				settleFan(p.block, s);
			} else settleNodes(p.root, s, p.nodes);
		}
	};
	for (const f of [upLeft, upRight, homoRight, downLeft, downRight]) settleFan(f, SAME);
	shiftOf.set(homo, { m: 1, dx: homoAt[0] - homo.x, dy: homoAt[1] - homo.y });
	shiftOf.set(past, { m: 1, dx: pastAt[0] - past.x, dy: pastAt[1] - past.y });

	const spine = (t: Node): ArrowRoute | null => {
		if (t === homo)
			return {
				points: [
					[root.x, root.y + R - 1],
					[homoAt[0], homoAt[1] - homo.h / 2],
				],
				bends: [0, 0],
			};
		if (t === past)
			return {
				points: [
					[pastAt[0], homoBottom - 2],
					[pastAt[0], pastAt[1] - past.h / 2],
				],
				bends: [0, 0],
			};
		return null;
	};
	const newRoute = (a: Arrow): ArrowRoute => {
		const t = a.target;
		const own = spine(t);
		if (own) return own;
		const f = laneFan.get(t);
		const r = f ? f.route.get(t)! : route.get(t)!;
		const s = f ? fanWorld.get(f)! : shiftOf.get(t)!;
		return { points: r.points.map((q) => at(s, q)), bends: [...r.bends] };
	};

	const routes = new Map(arrows.arrows.map((a) => [a, newRoute(a)]));

	for (const n of tree.nodes) {
		const s = shiftOf.get(n);
		if (s) [n.x, n.y] = at(s, [n.x, n.y]);
	}

	const spineShift = new Map<Node, Shift>();
	for (const [n, { strip }, top, bottom] of [
		[homo, homoRun, root.y + R, homoAt[1] - homo.h / 2],
		[past, pastRun, homoBottom, pastAt[1] - past.h / 2],
	] as const) {
		const ax = n.x;
		const mid = (top + bottom - arrowheadLength(n)) / 2;
		const c = chain.get(n);
		let side = ax - lineWidth(n) / 2;
		if (c && strip) {
			const left = ax - lineWidth(n) / 2 - CLEAR - strip.w;
			const ctop = mid - strip.h / 2;
			side = Math.min(side, left);
			vertical.set(n, { ...c, left, top: ctop, height: strip.h, strip, area: { x0: left - c.font, x1: left + strip.w + c.font, y0: ctop - c.font, y1: ctop + strip.h + c.font } });
		}
		const b = label.get(n)?.box;
		if (b) {
			const s = { m: 1, dx: side - CLEAR - b.x1, dy: mid - (b.y0 + b.y1) / 2 };
			spineShift.set(n, s);
			const v = vertical.get(n);
			if (v) v.area = union([v.area, boxAt(s, b)]);
		}
	}
	const labelShift = (n: Node) => spineShift.get(n) ?? shiftOf.get(n) ?? SAME;
	const nowhere: Box = { x0: root.x, x1: root.x, y0: root.y, y1: root.y };

	const drawn = (r: ArrowRoute) => (inward ? { points: [...r.points].reverse(), bends: [...r.bends].reverse() } : r);
	return {
		arrowOutline: new Map(arrows.arrows.map((a) => [a, new Path2D(arrowOutlinePath(drawn(routes.get(a)!), lineWidth(a.target), a.made))])),
		arrowCentreLine: new Map(arrows.arrows.map((a) => [a, new Path2D(centreLinePath(routes.get(a)!))])),
		arrowBox: new Map(arrows.arrows.map((a) => [a, boxAround(routes.get(a)!.points, lineWidth(a.target) + headWidth(lineWidth(a.target)))])),
		routeOf: (n: Node) => routes.get(arrows.arrows.find((a) => a.target === n)!)!,
		stepLabelX: (n: Node) => at(labelShift(n), [label.get(n)!.x, 0])[0],
		lastLegY: (n: Node) => (legY.get(n) ?? n.y) + labelShift(n).dy,
		stepLabelLines: (n: Node) => (hidden.has(n) ? [] : label.get(n)!.lines.map((l) => ({ ...l, y: l.y + labelShift(n).dy }))),
		stepLabelBox: (n: Node) => (hidden.has(n) ? nowhere : boxAt(labelShift(n), label.get(n)!.box)),
		cardChainOf: (n: Node): CardChainPlacement => {
			const v = vertical.get(n);
			if (v) return v;
			const c = chain.get(n)!;
			if (hidden.has(n)) return { ...c, strip: null, area: nowhere };
			const s = labelShift(n);
			const w = labels.cardChainWidth(n);
			return { ...c, left: s.m === 1 ? c.left + s.dx : -(c.left + w) + s.dx, top: c.top + s.dy, area: boxAt(s, c.area) };
		},
	};
};
