import { ROOT, headWidth, type Graph, type Node, type Arrow } from '../client/base';
import type { Box, Point, ArrowRoute, GraphLayout, LayoutOptions, InventoryCell, CardChainPlacement } from './types';
import { lay, assemble, pillShadowBox, type Laid, type Arranged } from './pipeline';
import { arrowOutlinePath, centreLinePath } from './arrowShape';
import { toolbarHeight } from '../toolbar';
import { layCheeseDisc } from './cheeseDisc';
import { COMB, combable, combed, trayBoxes, movedTrays } from './combSpecimens';

type Specimen = { said: string; top: string; only?: string[]; comb?: true };

const SPECIMENS: Specimen[] = [
	{ said: 'fan of 2', top: 'kulfi' },
	{ said: 'chain of single children', top: 'wheyCream' },
	{ said: 'fan of 5, photo and no photo', top: 'ayran' },
	{ said: 'fan of 6 with a story', top: 'dulce' },
	{ said: 'fan of 10, long label', top: 'dahi' },
	{ said: 'mixed fan: Khoa sweets with its own fan', top: 'khoa' },
	{ said: 'longest label', top: 'maltedMilk' },
	{ said: 'card chain on one arrow', top: 'tonedMilk' },
	{ said: 'split: step labels, link pill', top: 'skimmed', only: ['rennetCasein', 'caseinWhey'] },
	{ said: 'shared-step hub', top: 'lactose', only: ['inhalers', 'tabletLactose', 'lactitol'] },
	{ said: 'flags, animals, seal', top: 'grilling', only: ['halloumi'] },
	{ said: 'ruler', top: 'mpc' },
	{ said: 'ruler with hub and subtree', top: 'skimmedPowder' },
	{ said: 'cheese table', top: 'grana' },
	{ said: 'bus of cheese tables', top: 'curdSurface', only: ['insect', 'softGoat', 'blue'] },
];

const DISC = true;
const SHOWN: Specimen[] = [...SPECIMENS, ...(COMB ? SPECIMENS.filter((s) => combable(s.top)).map((s): Specimen => ({ ...s, said: `comb: ${s.top}`, comb: true })) : [])];
const COLUMNS = 5;
const PAD = 40;
const CAPTION = 28;
const AWAY = 1200;

const subGraph = (data: Graph, { top, only }: Specimen, tag: string): Graph | null => {
	const byId = new Map(data.nodes.map((n) => [n.id, n]));
	if (!byId.has(top) || !byId.has(ROOT)) return null;
	const kids = new Map<string, string[]>();
	for (const l of data.links) kids.set(l.source, [...(kids.get(l.source) ?? []), l.target]);
	const ids = new Set<string>();
	const take = (id: string) => {
		ids.add(id);
		for (const k of kids.get(id) ?? []) if (id !== top || !only || only.includes(k)) take(k);
	};
	take(top);
	const name = (id: string) => (ids.has(id) ? `${tag}${id}` : id);
	const ghosts = [...new Set([...ids].flatMap((id) => byId.get(id)!.link ?? []))].filter((id) => !ids.has(id) && byId.has(id));
	return {
		...data,
		nodes: [
			{ ...byId.get(ROOT)! },
			...[...ids].map((id) => ({ ...byId.get(id)!, id: name(id), specimen: id })),
			...ghosts.map((id) => ({ ...byId.get(id)! })),
		],
		links: [
			{ source: ROOT, target: name(top), weight: 1 },
			...ghosts.map((id) => ({ source: ROOT, target: id, weight: 1 })),
			...data.links.filter((l) => ids.has(l.source) && ids.has(l.target)).map((l) => ({ ...l, source: name(l.source), target: name(l.target) })),
		],
		splits: data.splits
			.filter((s) => ids.has(s.from))
			.map((s) => ({ ...s, from: name(s.from), ids: s.ids.filter((id) => ids.has(id)).map(name) }))
			.filter((s) => s.ids.length > 1),
	};
};

const shifted = ({ tree, sizes, labels, arrows, placed, inward }: Laid, dx: number, dy: number): Arranged => {
	const by = ([x, y]: Point): Point => [x + dx, y + dy];
	const moveBox = (b: Box): Box => ({ ...b, x0: b.x0 + dx, x1: b.x1 + dx, y0: b.y0 + dy, y1: b.y1 + dy });
	const routes = new Map(arrows.arrows.map((a) => {
		const r = arrows.routeOf(a.target);
		return [a, { points: r.points.map(by), bends: [...r.bends] }];
	}));
	const label = new Map(labels.nodesWithStepLabel.map((n) => [n, { x: placed.stepLabelX(n) + dx, lines: placed.stepLabelLines(n).map((l) => ({ ...l, y: l.y + dy })), box: moveBox(placed.stepLabelBox(n)) }]));
	const chain = new Map(labels.nodesWithCardChain.map((n): [Node, CardChainPlacement] => {
		const c = placed.cardChainOf(n);
		return [n, { ...c, left: c.left + dx, top: c.top + dy, area: moveBox(c.area) }];
	}));
	const legY = new Map(tree.nodes.map((n) => [n, placed.lastLegY(n) + dy]));
	for (const n of tree.nodes) {
		n.x += dx;
		n.y += dy;
	}
	const drawn = (r: ArrowRoute) => (inward ? { points: [...r.points].reverse(), bends: [...r.bends].reverse() } : r);
	const width = (a: Arrow) => sizes.lineWidth(a.target);
	const around = (ps: Point[], pad: number): Box => ({
		x0: Math.min(...ps.map(([x]) => x)) - pad,
		x1: Math.max(...ps.map(([x]) => x)) + pad,
		y0: Math.min(...ps.map(([, y]) => y)) - pad,
		y1: Math.max(...ps.map(([, y]) => y)) + pad,
	});
	return {
		arrowOutline: new Map(arrows.arrows.map((a) => [a, new Path2D(arrowOutlinePath(drawn(routes.get(a)!), width(a), a.made))])),
		arrowCentreLine: new Map(arrows.arrows.map((a) => [a, new Path2D(centreLinePath(routes.get(a)!))])),
		arrowBox: new Map(arrows.arrows.map((a) => [a, around(routes.get(a)!.points, width(a) + headWidth(width(a)))])),
		stepLabelX: (n) => label.get(n)!.x,
		stepLabelLines: (n) => label.get(n)!.lines,
		stepLabelBox: (n) => label.get(n)!.box,
		cardChainOf: (n) => chain.get(n)!,
		lastLegY: (n) => legY.get(n) ?? n.y,
	};
};

const union = (boxes: Box[]): Box => ({
	x0: Math.min(...boxes.map((b) => b.x0)),
	x1: Math.max(...boxes.map((b) => b.x1)),
	y0: Math.min(...boxes.map((b) => b.y0)),
	y1: Math.max(...boxes.map((b) => b.y1)),
});

export const withInventory = (main: GraphLayout, data: Graph, opts: LayoutOptions): GraphLayout => {
	const laid = SHOWN.flatMap((s, i) => {
		const g = subGraph(data, s, `inventory${i}:`);
		if (!g) return [];
		let l = lay(g, { inward: opts.inward });
		const top = l.tree.byId.get(`inventory${i}:${s.top}`)!;
		const under = (n: Node): boolean => n === top || (l.tree.parent.has(n) && under(l.tree.parent.get(n)!));
		const kept = new Set(l.tree.nodes.filter(under));
		const below = (n: Node) => kept.has(n) && n !== top;
		const combL = s.comb ? combed(l, top, kept) : l;
		if (!combL) return [];
		l = combL;
		const arrows = l.arrows.arrows.filter((a) => below(a.target));
		const boxes = () => [
			...[...kept].filter((n) => !n.hub).map((n) => ({ ...pillShadowBox(n), y0: Math.min(pillShadowBox(n).y0, n.y - n.h / 2 - toolbarHeight(n)) })),
			...arrows.map((a) => l.arrows.arrowBox.get(a)!),
			...l.labels.nodesWithStepLabel.filter(below).map(l.placed.stepLabelBox),
			...l.labels.nodesWithCardChain.filter(below).map((n) => l.placed.cardChainOf(n).area),
			...[...l.panels.panels.keys()].filter((n) => kept.has(n)).map(l.panels.panelBox),
			...trayBoxes(l),
		];
		return [{ said: s.said, top, kept, below, arrows, box: union(boxes()), at: (dx: number, dy: number) => assemble(l, shifted(l, dx, dy)), trays: (dx: number, dy: number) => movedTrays(l, dx, dy) }];
	});
	const disc = DISC ? layCheeseDisc(data, 'inventory:disc:', opts.inward) : null;
	if (!laid.length && !disc) return main;

	const rows = Math.ceil(laid.length / COLUMNS);
	const wide = Array.from({ length: COLUMNS }, (_, c) => Math.max(0, ...laid.filter((_, i) => i % COLUMNS === c).map((p) => p.box.x1 - p.box.x0)));
	const tall = Array.from({ length: rows }, (_, r) => Math.max(0, ...laid.filter((_, i) => Math.floor(i / COLUMNS) === r).map((p) => p.box.y1 - p.box.y0)));
	const x0 = main.bounds.x + main.bounds.width + AWAY;
	const discTall = disc ? disc.box.y1 - disc.box.y0 + 2 * PAD + CAPTION : 0;
	const y0 = main.bounds.y + discTall;
	const colX = (c: number) => x0 + wide.slice(0, c).reduce((t, w) => t + w + 2 * PAD, 0);
	const rowY = (r: number) => y0 + tall.slice(0, r).reduce((t, h) => t + h + 2 * PAD + CAPTION, 0);

	const owner = new Map<Node, GraphLayout>();
	const cells: InventoryCell[] = [];
	const discPart = disc && (() => {
		const cell = { x0, y0: main.bounds.y, x1: x0 + disc.box.x1 - disc.box.x0 + 2 * PAD, y1: main.bounds.y + discTall };
		const [dx, dy] = [cell.x0 + PAD - disc.box.x0, cell.y0 + CAPTION + PAD - disc.box.y0];
		const sub = disc.at(dx, dy, [disc.port.at[0] + dx, cell.y0]);
		cells.push({ box: cell, said: 'cheese disc' });
		for (const n of disc.kept) owner.set(n, sub);
		return { ...disc, below: (n: Node) => disc.kept.has(n) && n !== disc.top, sub };
	})();
	const parts = [...(discPart ? [discPart] : []), ...laid.map((p, i) => {
		const c = i % COLUMNS;
		const r = Math.floor(i / COLUMNS);
		const cell = { x0: colX(c), y0: rowY(r), x1: colX(c) + wide[c] + 2 * PAD, y1: rowY(r) + tall[r] + 2 * PAD + CAPTION };
		const [dx, dy] = [cell.x0 + PAD - p.box.x0, cell.y0 + CAPTION + PAD - p.box.y0];
		const sub = p.at(dx, dy);
		cells.push({ box: cell, said: p.said }, ...p.trays(dx, dy));
		for (const n of p.kept) owner.set(n, sub);
		return { ...p, sub };
	})];
	const of = (n: Node) => owner.get(n) ?? main;
	const nodes = parts.flatMap((p) => [...p.kept]);
	const arrows = parts.flatMap((p) => p.arrows);
	const ours = new Set(arrows);
	const kids = parts.flatMap((p) => [...p.kept].flatMap((n): [Node, Node[]][] => (p.sub.children.has(n) ? [[n, p.sub.children.get(n)!]] : [])));
	const merged = <K, V>(base: Map<K, V>, pick: (sub: GraphLayout) => Map<K, V>, has: (k: K) => boolean) =>
		new Map([...base, ...parts.flatMap((p) => [...pick(p.sub)].filter(([k]) => has(k)))]);
	const kept = (n: Node) => owner.has(n);
	const below = (n: Node) => parts.some((p) => p.below(n));
	const box = union(cells.map((c) => c.box));
	const all = union([{ x0: main.bounds.x, y0: main.bounds.y, x1: main.bounds.x + main.bounds.width, y1: main.bounds.y + main.bounds.height }, box]);

	return {
		...main,
		nodes: [...main.nodes, ...nodes],
		parent: new Map([...main.parent, ...parts.flatMap((p) => [...p.kept].filter((n) => n !== p.top).map((n): [Node, Node] => [n, p.sub.parent.get(n)!]))]),
		children: new Map([...main.children, ...kids]),
		panelContents: merged(main.panelContents, (s) => s.panelContents, kept),
		panelContaining: (n) => of(n).panelContaining(n),
		rulerTickX: (r, v) => of(r).rulerTickX(r, v),

		nodesWithPills: [...main.nodesWithPills, ...nodes.filter((n) => !n.hub)],
		scaleOf: (n) => of(n).scaleOf(n),
		photoSize: (n) => of(n).photoSize(n),
		thickness: (n) => of(n).thickness(n),
		pillCornerRadius: (n) => of(n).pillCornerRadius(n),
		pillRimWidth: (n) => of(n).pillRimWidth(n),

		nodesWithStepLabel: [...main.nodesWithStepLabel, ...parts.flatMap((p) => p.sub.nodesWithStepLabel.filter(p.below))],
		nodesWithCardChain: [...main.nodesWithCardChain, ...parts.flatMap((p) => p.sub.nodesWithCardChain.filter(p.below))],
		hasStepLabel: (n) => (owner.has(n) ? below(n) && of(n).hasStepLabel(n) : main.hasStepLabel(n)),
		hasCardChain: (n) => (owner.has(n) ? below(n) && of(n).hasCardChain(n) : main.hasCardChain(n)),
		stepLabelFont: (n) => of(n).stepLabelFont(n),
		lastLegY: (n) => of(n).lastLegY(n),
		stepLabelX: (n) => of(n).stepLabelX(n),
		stepLabelLines: (n) => of(n).stepLabelLines(n),
		stepLabelBox: (n) => of(n).stepLabelBox(n),
		cardChainOf: (n) => of(n).cardChainOf(n),

		panels: merged(main.panels, (s) => s.panels, kept),
		panelBox: (n) => of(n).panelBox(n),

		arrows: [...main.arrows, ...arrows],
		clickableArrows: [...main.clickableArrows, ...arrows.filter((a) => of(a.target).hasStepDetails(a.target))],
		hasStepDetails: (n) => of(n).hasStepDetails(n),
		arrowOutline: merged(main.arrowOutline, (s) => s.arrowOutline, (a) => ours.has(a)),
		arrowCentreLine: merged(main.arrowCentreLine, (s) => s.arrowCentreLine, (a) => ours.has(a)),
		arrowBox: merged(main.arrowBox, (s) => s.arrowBox, (a) => ours.has(a)),

		bounds: { x: all.x0, y: all.y0, width: all.x1 - all.x0, height: all.y1 - all.y0 },
		inventory: { box, cells, captionFont: CAPTION * 0.6, has: kept },
		heroes: [...main.heroes, ...parts.flatMap((p) => p.sub.heroes)],
	};
};
