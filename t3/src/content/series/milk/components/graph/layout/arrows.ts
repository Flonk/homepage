import { CORNER, headWidth, type Node, type Arrow } from '../client/base';
import type {
	ProductTree,
	NodeSizes,
	StepLabelSizes,
	ParentToChildGaps,
	TrunkStrands,
	RulerAndPanelContents,
	RulerLists,
	ArrowPaths,
	ArrowRoute,
	TrunkStrand,
	Point,
	Box,
} from './types';
import { offsetRoute, arrowOutlinePath, centreLinePath } from './arrowShape';
import { nestedBend } from './gaps';
import { busGeometry, labelRoom } from './bus';

interface ArrowInputs {
	tree: ProductTree;
	sizes: NodeSizes;
	labels: StepLabelSizes;
	gaps: ParentToChildGaps;
	strands: TrunkStrands;
	contents: RulerAndPanelContents;
	rulers: RulerLists;
	inward?: boolean;
}

export const routeArrows = ({ tree, sizes, labels, gaps, strands: trunk, contents, rulers, inward }: ArrowInputs): ArrowPaths => {
	const labelHeight = labelRoom(labels);
	const { root, parent, childrenOf } = tree;
	const { lineWidth, arrowheadLength, milkRadius } = sizes;
	const { trunkHalfWidth, trunkX } = gaps;

	const madeFrom = (n: Node): Node => {
		const p = parent.get(n)!;
		return p.hub ? madeFrom(p) : p;
	};
	const arrows: Arrow[] = [...parent].filter(([n]) => !contents.panelContaining(n) && !n.hub).map(([n]) => ({ source: madeFrom(n), target: n, made: true }));

	const strands = new Map<Node, TrunkStrand>();
	const turnStrandsOf = (p: Node) => {
		const { slots: at, up, down } = trunk.strandSides(p);
		const start = trunkX(p) - trunkHalfWidth(p);
		for (const side of [up, down]) {
			let past = 0;
			const bus = side === down ? gaps.busWidth(p) : 0;
			let inner = bus ? CORNER + bus / 2 : CORNER;
			let before = bus;
			let angleBefore = Math.PI / 2;
			for (const k of side) {
				const turnX = start + past + lineWidth(k) / 2;
				strands.set(k, { y: at.get(k)!, turnX, peelX: turnX, bends: [], angle: Math.PI / 2 });
				past += lineWidth(k);
				const q = elbowPoints(p, k);
				if (q.length < 4) continue;
				const w = lineWidth(k) / 2;
				const jog = Math.abs(q[2][1] - q[1][1]);
				let first = Math.min(nestedBend(inner, before, lineWidth(k)), turnX - q[0][0]);
				let last = CORNER + w;
				const angle = Math.min(angleBefore, jog >= first + last ? Math.PI / 2 : Math.acos(1 - jog / (first + last)));
				const bendX = turnX - first + first * Math.tan(angle / 2);
				const peelX = bendX + (angle < Math.PI / 2 ? jog / Math.tan(angle) : 0);
				const into = q[3][0] - peelX;
				const room = Math.max(into - (k.hub ? 0 : arrowheadLength(k)), into / 2);
				last = Math.min(last, room / Math.tan(angle / 2));
				Object.assign(strands.get(k)!, { turnX: bendX, peelX, bends: [0, first, last], angle });
				inner = first;
				before = lineWidth(k);
				angleBefore = angle;
			}
		}
	};
	const elbowPoints = (s: Node, t: Node): Point[] => {
		const x1 = s === root ? s.x + Math.sqrt(Math.max(0, milkRadius ** 2 - trunkHalfWidth(s) ** 2)) - 1 : s.x + (s.w - 2) / 2;
		const x2 = t.hub ? t.x + 1 : t.x - t.w / 2;
		const strand = strands.get(t);
		if (!strand) throw new Error(`MilkGraph: no strand for ${t.id} under ${s.id}`);
		const { y, turnX, peelX } = strand;
		if (trunk.isLevel(t.y - y))
			return [
				[x1, y],
				[x2, y],
			];
		return [
			[x1, y],
			[turnX, y],
			[peelX, t.y],
			[x2, t.y],
		];
	};
	const busRoute = (s: Node, t: Node): ArrowRoute => {
		const bus = busGeometry(s, contents.busUnder.get(s)!, lineWidth, labelHeight, gaps.straightRun(s));
		const row = bus.rowOf(t);
		const by = bus.offset.get(t)!;
		const across = bus.rowOffset.get(t)!;
		const out = s.y + trunkHalfWidth(s) + by;
		const down = bus.x - by;
		const along = bus.middleY(row) + across;
		return {
			points: [
				[s.x + (s.w - 2) / 2, out],
				[down, out],
				[down, along],
				[t.x, along],
				[t.x, t.y - t.h / 2],
			],
			bends: [0, CORNER + bus.width / 2 - by, CORNER + bus.widthOf(row) / 2 + across, CORNER + lineWidth(t) / 2, 0],
		};
	};
	const cornerPoints = (s: Node, t: Node): Point[] => {
		if (t.at == null || !contents.hungUnderRuler.has(s)) return elbowPoints(s, t);
		return [
			[rulers.rulerTickX(s, t.at!), s.y + rulers.rulerBottom(s)],
			[t.x, t.y - t.h / 2],
		];
	};
	const routeOf = (t: Node): ArrowRoute => {
		const p = parent.get(t)!;
		if (contents.busAbove(t)) return busRoute(p, t);
		const points = cornerPoints(p, t);
		const strand = strands.get(t);
		const own = { points, bends: points.map((_, i) => strand?.bends[i] ?? CORNER) };
		if (!p.hub) return own;
		const into = offsetRoute(routeOf(p), (strands.get(t)?.y ?? t.y) - p.y);
		return {
			points: [...into.points.slice(0, -1), ...own.points.slice(1)],
			bends: [...into.bends.slice(0, -1), ...own.bends.slice(1)],
		};
	};

	const turnAllStrands = (p: Node) => {
		turnStrandsOf(p);
		for (const k of [...childrenOf(p), ...(contents.busUnder.get(p) ?? [])]) turnAllStrands(k);
	};
	turnAllStrands(root);

	const drawn = (t: Node): ArrowRoute => {
		const r = routeOf(t);
		return inward ? { points: [...r.points].reverse(), bends: [...r.bends].reverse() } : r;
	};
	const boxAround = (points: Point[], pad: number): Box => ({
		x0: Math.min(...points.map(([x]) => x)) - pad,
		x1: Math.max(...points.map(([x]) => x)) + pad,
		y0: Math.min(...points.map(([, y]) => y)) - pad,
		y1: Math.max(...points.map(([, y]) => y)) + pad,
	});
	const hasStepDetails = (n: Node) => !!(n.how?.holds?.length || n.how?.text);
	return {
		arrows,
		clickableArrows: arrows.filter((a) => hasStepDetails(a.target)),
		hasStepDetails,
		strands,
		routeOf,
		arrowOutline: new Map(arrows.map((a) => [a, new Path2D(arrowOutlinePath(drawn(a.target), lineWidth(a.target), a.made))])),
		arrowCentreLine: new Map(arrows.map((a) => [a, new Path2D(centreLinePath(routeOf(a.target)))])),
		arrowBox: new Map(arrows.map((a) => [a, boxAround(routeOf(a.target).points, lineWidth(a.target) + headWidth(lineWidth(a.target)))])),
	};
};
