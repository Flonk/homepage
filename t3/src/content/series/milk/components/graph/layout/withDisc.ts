import type { Graph, Node, Arrow } from '../client/base';
import type { ArrowRoute, GraphLayout, Stand, Point } from './types';
import type { DiscPart } from './cheeseDisc';
import { DISC } from './cheeseTree';

export const discReach = ({ top, box, port }: DiscPart) => {
	const sides: [number, Point][] = [
		[box.x1 - top.x, [1, 0]],
		[top.x - box.x0, [-1, 0]],
		[box.y1 - top.y, [0, 1]],
		[top.y - box.y0, [0, -1]],
	];
	const away = sides.filter(([, [x, y]]) => -(x * port.dir[0] + y * port.dir[1]) < 0.5).map(([d]) => d);
	return Math.max(Math.hypot(port.at[0] - top.x, port.at[1] - top.y), ...away);
};

const turned = (disc: DiscPart, want: number): DiscPart | null => (Math.abs(Math.atan2(Math.sin(disc.facing - want), Math.cos(disc.facing - want))) < 1e-3 ? disc : null);

export const standInForDisc = (data: Graph, disc: DiscPart): { data: Graph; stands: Map<string, Stand> } => {
	const gone = new Set([...disc.kept].map((n) => n.specimen ?? n.id).filter((id) => id !== DISC));
	const into = data.links.filter((l) => gone.has(l.target) && !gone.has(l.source));
	const like = data.nodes.find((n) => n.id === into[0]?.target);
	const stand: Node = { ...disc.top, ...(like && { group: like.group, niche: like.niche, groups: like.groups, how: like.how }), id: DISC, x: 0, y: 0, w: 0, h: 0, dist: 0, round: undefined, specimen: undefined, step: undefined };
	const sources = [...new Set(into.map((l) => l.source))];
	return {
		data: {
			...data,
			nodes: [...data.nodes.filter((n) => !gone.has(n.id)), stand],
			links: [
				...data.links.filter((l) => !gone.has(l.source) && !gone.has(l.target)),
				...sources.slice(0, 1).map((source) => ({ source, target: DISC, weight: Math.min(...into.filter((l) => l.source === source).map((l) => l.weight)) })),
			],
			splits: data.splits
				.filter((s) => !gone.has(s.from))
				.map((s) => ({ ...s, ids: [...new Set(s.ids.map((id) => (gone.has(id) ? DISC : id)))] }))
				.filter((s) => s.ids.length > 1),
		},
		stands: new Map([[DISC, { w: 2 * discReach(disc), h: 2 * discReach(disc), line: disc.port.width, made: gone.size - 1 }]]),
	};
};

export const swapInDisc = (main: GraphLayout, routeOf: (n: Node) => ArrowRoute, sized: DiscPart, layFacing: (facing: number) => DiscPart | null): GraphLayout => {
	const stand = main.nodes.find((n) => n.id === DISC);
	const fed = stand && main.arrows.find((a) => a.target === stand);
	if (!stand || !fed) return main;
	const route = routeOf(stand);
	const [E, B] = [route.points.at(-1)!, route.points.at(-2)!];
	const l = Math.hypot(E[0] - B[0], E[1] - B[1]) || 1;
	const D: Point = [(E[0] - B[0]) / l, (E[1] - B[1]) / l];
	const reach = discReach(sized);
	const want = Math.atan2(-D[1], -D[0]);
	const disc = turned(sized, want) ?? layFacing(want);
	if (!disc) return main;
	const { box } = disc;
	const [dx, dy] = [E[0] + D[0] * reach - disc.top.x, E[1] + D[1] * reach - disc.top.y];
	const sub = disc.at(dx, dy, route);
	const into = disc.arrows.find((a) => a.target === disc.top)!;
	const joined: Arrow = { ...into, source: fed.source };
	const swap = (a: Arrow) => (a === into ? joined : a);
	const arrows = disc.arrows.map(swap);
	const from = main.parent.get(stand)!;
	const kept = disc.kept;
	const of = (n: Node) => (kept.has(n) ? sub : main);
	const subMap = <V>(m: Map<Arrow, V>) => [...m].filter(([a]) => disc.arrows.includes(a)).map(([a, v]): [Arrow, V] => [swap(a), v]);
	const mainMap = <V>(m: Map<Arrow, V>) => [...m].filter(([a]) => a !== fed);
	const moved = { x0: box.x0 + dx, x1: box.x1 + dx, y0: box.y0 + dy, y1: box.y1 + dy };
	const b = main.bounds;
	const x0 = Math.min(b.x, moved.x0);
	const y0 = Math.min(b.y, moved.y0);
	const x1 = Math.max(b.x + b.width, moved.x1);
	const y1 = Math.max(b.y + b.height, moved.y1);

	return {
		...main,
		nodes: [...main.nodes.filter((n) => n !== stand), ...kept],
		parent: new Map([...[...main.parent].filter(([n]) => n !== stand), [disc.top, from], ...[...kept].filter((n) => n !== disc.top).map((n): [Node, Node] => [n, sub.parent.get(n)!])]),
		children: new Map([
			...[...main.children].filter(([n]) => n !== stand).map(([n, ks]): [Node, Node[]] => [n, ks.map((k) => (k === stand ? disc.top : k))]),
			...[...kept].flatMap((n): [Node, Node[]][] => (sub.children.has(n) ? [[n, sub.children.get(n)!]] : [])),
		]),
		panelContents: new Map([...main.panelContents, ...[...sub.panelContents].filter(([n]) => kept.has(n))]),
		panelContaining: (n) => of(n).panelContaining(n),
		rulerTickX: (r, v) => of(r).rulerTickX(r, v),

		nodesWithPills: [...main.nodesWithPills.filter((n) => n !== stand), ...[...kept].filter((n) => !n.hub)],
		scaleOf: (n) => of(n).scaleOf(n),
		photoSize: (n) => of(n).photoSize(n),
		thickness: (n) => of(n).thickness(n),
		pillCornerRadius: (n) => of(n).pillCornerRadius(n),
		pillRimWidth: (n) => of(n).pillRimWidth(n),

		nodesWithStepLabel: [...main.nodesWithStepLabel.filter((n) => n !== stand), ...sub.nodesWithStepLabel.filter((n) => kept.has(n))],
		nodesWithCardChain: [...main.nodesWithCardChain.filter((n) => n !== stand), ...sub.nodesWithCardChain.filter((n) => kept.has(n))],
		hasStepLabel: (n) => of(n).hasStepLabel(n),
		hasCardChain: (n) => of(n).hasCardChain(n),
		stepLabelFont: (n) => of(n).stepLabelFont(n),
		lastLegY: (n) => of(n).lastLegY(n),
		stepLabelX: (n) => of(n).stepLabelX(n),
		stepLabelLines: (n) => of(n).stepLabelLines(n),
		stepLabelBox: (n) => of(n).stepLabelBox(n),
		cardChainOf: (n) => of(n).cardChainOf(n),

		panels: new Map([...main.panels, ...[...sub.panels].filter(([n]) => kept.has(n))]),
		panelBox: (n) => of(n).panelBox(n),

		arrows: [...main.arrows.filter((a) => a !== fed), ...arrows],
		clickableArrows: [...main.clickableArrows.filter((a) => a !== fed), ...arrows.filter((a) => sub.hasStepDetails(a.target))],
		hasStepDetails: (n) => of(n).hasStepDetails(n),
		arrowOutline: new Map([...mainMap(main.arrowOutline), ...subMap(sub.arrowOutline)]),
		arrowCentreLine: new Map([...mainMap(main.arrowCentreLine), ...subMap(sub.arrowCentreLine)]),
		arrowBox: new Map([...mainMap(main.arrowBox), ...subMap(sub.arrowBox)]),

		bounds: { x: x0, y: y0, width: x1 - x0, height: y1 - y0 },
		heroes: [...main.heroes, ...sub.heroes],
	};
};
