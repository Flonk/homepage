import { CORNER, headWidth, headLength, type Node } from '../client/base';
import type { Box, InventoryCell, ArrowRoute, Point, CardChainPlacement } from './types';
import type { Laid } from './pipeline';
import { LABEL_LEADING } from './stepLabels';
import { combLayout, type CombNode } from './comb';

export const COMB = true;
const SKIP = ['extraHard', 'rennetCurd', 'mpc', 'skimmedPowder'];

type Tray = { box: Box; said: string };
type Combed = Laid & { trays: Tray[] };

export const combable = (top: string) => !SKIP.includes(top);
export const trayBoxes = (l: Laid): Box[] => ('trays' in l ? (l as Combed).trays.map((t) => t.box) : []);
export const movedTrays = (l: Laid, dx: number, dy: number): InventoryCell[] =>
	'trays' in l ? (l as Combed).trays.map((t) => ({ said: t.said, tray: true, box: { x0: t.box.x0 + dx, x1: t.box.x1 + dx, y0: t.box.y0 + dy, y1: t.box.y1 + dy } })) : [];

export const combed = (l: Laid, top: Node, kept: Set<Node>): Combed | null => {
	const { tree, sizes, labels, placed, arrows } = l;
	if ([...kept].some((n) => n.scale || n.panel || n.table || n.at != null) || !tree.childrenOf(top).length) return null;
	const sized = (n: Node) => {
		const label = labels.nodesWithStepLabel.includes(n);
		const chain = labels.nodesWithCardChain.includes(n);
		if (!label && !chain) return undefined;
		const f = labels.stepLabelFont(n);
		const lines = label ? labels.labelTextLines(n).length : 0;
		const half = chain ? labels.cardChainBottom(n) : 0;
		const line = sizes.lineWidth(n) / 2;
		const up = label ? labels.labelClearance(n) + f * (1.35 + (lines - 1) * LABEL_LEADING) : 0;
		return { w: Math.max(label ? labels.stepLabelWidth.get(n)! : 0, chain ? labels.cardChainWidth(n) : 0), a: Math.max(half, up, line), b: Math.max(half, line) };
	};
	const build = (n: Node): CombNode => {
		const lw = sizes.lineWidth(n);
		return { id: n.id, w: n.hub ? 0 : n.w, h: n.hub ? 0 : n.h, lw, tick: headLength(lw) + 6, hub: !!n.hub, example: !!n.example, card: n === top ? undefined : sized(n), children: tree.childrenOf(n).filter((k) => kept.has(k)).map(build) };
	};
	const blk = combLayout(build(top));
	const byId = new Map(tree.nodes.map((n) => [n.id, n]));
	const at = new Map<Node, { x: number; y: number }>();
	const trays: Tray[] = [];
	for (const b of blk.boxes) {
		const n = byId.get(b.nid)!;
		if (b.k === 'tray') trays.push({ said: n.label, box: { x0: b.x, x1: b.x + b.w, y0: b.y, y1: b.y + b.h } });
		else if (b.k === 'card') at.set(n, { x: b.x + b.w / 2, y: b.y + b.a! });
		else {
			n.x = b.x + (b.k === 'dot' ? b.w : n.w) / 2;
			n.y = b.y + b.h / 2;
		}
	}
	const routes = new Map<Node, ArrowRoute>();
	for (const a of arrows.arrows) {
		const r = blk.routes.get(a.target.id);
		if (r && kept.has(a.target) && a.target !== top) routes.set(a.target, { points: r.p, bends: r.p.map((_, i) => (i === 0 || i === r.p.length - 1 ? 0 : CORNER)) });
	}
	const shown = arrows.arrows.filter((a) => routes.has(a.target));
	const around = (ps: Point[], pad: number): Box => ({ x0: Math.min(...ps.map(([x]) => x)) - pad, x1: Math.max(...ps.map(([x]) => x)) + pad, y0: Math.min(...ps.map(([, y]) => y)) - pad, y1: Math.max(...ps.map(([, y]) => y)) + pad });
	const label = (n: Node) => {
		const { x, y } = at.get(n)!;
		const f = labels.stepLabelFont(n);
		const L = labels.labelTextLines(n);
		const base = y - labels.labelClearance(n) - f * 0.45;
		const lines = L.map((said, i) => ({ said, y: base + f * (-(L.length - 1) * LABEL_LEADING + i * LABEL_LEADING) }));
		return { x, base, lines, f };
	};
	const own = (n: Node) => at.has(n);
	const moved: Laid['placed'] = {
		lastLegY: (n) => (own(n) ? at.get(n)!.y : kept.has(n) ? n.y : placed.lastLegY(n)),
		stepLabelX: (n) => (own(n) ? at.get(n)!.x : placed.stepLabelX(n)),
		stepLabelLines: (n) => (own(n) ? label(n).lines : placed.stepLabelLines(n)),
		stepLabelBox: (n) => {
			if (!own(n)) return placed.stepLabelBox(n);
			const { x, lines, f } = label(n);
			const w = labels.stepLabelWidth.get(n)! / 2;
			return { x0: x - w, x1: x + w, y0: lines[0].y - f, y1: lines.at(-1)!.y + f * 0.3 };
		},
		cardChainOf: (n): CardChainPlacement => {
			if (!own(n)) return placed.cardChainOf(n);
			const { x, y } = at.get(n)!;
			const font = sizes.cardChainFont(n);
			const top0 = y + labels.cardChainTop(n);
			const wide = Math.max(labels.stepLabelWidth.get(n) ?? 0, labels.cardChainWidth(n)) + 2 * font;
			const f = labels.stepLabelFont(n);
			const labelTop = n.step ? label(n).base - f * (0.9 + (labels.labelTextLines(n).length - 1) * LABEL_LEADING) : top0;
			return { font, left: x - labels.cardChainWidth(n) / 2, top: top0, height: labels.cardChainHeight(n) - font * 0.6, strip: labels.cardsOf(n).length ? labels.cardChainLayout(n) : null, area: { x0: x - wide / 2, x1: x + wide / 2, y0: labelTop, y1: top0 + labels.cardChainHeight(n) } };
		},
	};
	return {
		...l,
		placed: moved,
		arrows: {
			...arrows,
			arrows: shown,
			clickableArrows: arrows.clickableArrows.filter((a) => routes.has(a.target)),
			routeOf: (t) => routes.get(t) ?? arrows.routeOf(t),
			arrowBox: new Map(shown.map((a) => [a, around(routes.get(a.target)!.points, sizes.lineWidth(a.target) + headWidth(sizes.lineWidth(a.target)))])),
		},
		trays,
	};
};
