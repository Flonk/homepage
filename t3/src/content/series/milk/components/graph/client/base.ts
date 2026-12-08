import type * as S from '../schema';
import { SIZE_EXPONENT, MILK } from '../settings';

export type Node = S.PageNode & {
	x: number;
	y: number;
	w: number;
	h: number;
	dist: number;
	hub?: true;
	story?: true;
	specimen?: string;
	round?: true;
};
export type Arrow = { source: Node; target: Node; made: boolean };

export const ROOT = 'raw';
export const NODE_H = 40;
export const LINE = 15;
export const PAD_X = 14;
export const FONT = 13;
export const ROOT_WORD = 0.7;
export const GAP_X = 56;
export const STEP_FONT = 10;
export const STEP_PAD = 16;
export const RADIUS = 2;
export const FOUND_HEIGHT = 44;
export const PACKING = 0.8;
export const PICTURE_GAP = 6;
export const LINK_MARK = 11;
export const LINK_ROOM = LINK_MARK + 6;
export const APART = 40;
export const ROW_GAP = 8;
export const sizeOf = (made: number) => (1 + made) ** SIZE_EXPONENT;
export { MILK };
export const STRAND = 1.5;
export const headWidth = (line: number) => line;
export const headLength = (line: number) => 0.8 * Math.max(line, 7) + 4;
export const CORNER = 8;
export const MARGIN = 16;
export const MAX_ZOOM = 2000;
const RULE_PX = 20;
export const unitPx = (scale: { px?: number }) => scale.px ?? RULE_PX;
export const RULER_END = 4 * PAD_X + 48;
export const DROP = 36;
export const TIER_GAP = 28;
export const SIDE_GAP = 10;
export const PANEL_PADDING = 18;

let sans = '';
export const SANS = () => (sans ||= getComputedStyle(document.documentElement).getPropertyValue('--font-sans').trim() || 'sans-serif');
let mono = '';
export const MONO = () => (mono ||= getComputedStyle(document.documentElement).getPropertyValue('--font-mono').trim() || 'monospace');
let serif = '';
export const SERIF = () => (serif ||= getComputedStyle(document.documentElement).getPropertyValue('--font-prose').trim() || 'serif');
export const FACES = ['400', 'italic 400', '600'];
let ruler: CanvasRenderingContext2D | null = null;
let rulerFont = '';
export const measure = (said: string, px: number, face = '400', family = SANS()) => {
	const font = `${face} 100px ${family}`;
	ruler ??= document.createElement('canvas').getContext('2d')!;
	if (font !== rulerFont) ruler.font = rulerFont = font;
	return Math.max(...said.split('\n').map((l) => (ruler!.measureText(l).width * px) / 100 + spacing * [...l].length));
};
export let spacing = 0;
export const setSpacing = (to: number) => {
	spacing = to;
};

let drawn = 0;
export const nextUid = () => `milk-${++drawn}`;
export type Graph = Omit<S.Payload, 'nodes'> & { nodes: Node[] };
export const only = (data: Graph, milks: Set<S.Beast>): Graph => {
	if (!milks.size) return data;
	const byId = new Map(data.nodes.map((n) => [n.id, n]));
	const fits = (n: Node): S.Beast[] => ((n.link && byId.get(n.link)) || n).beasts ?? ['cow'];
	const parent = new Map(data.links.map((l) => [l.target, l.source]));
	const kept = new Set([ROOT]);
	for (const n of data.nodes)
		if (fits(n).some((m) => milks.has(m))) for (let id: string | undefined = n.id; id && !kept.has(id); id = parent.get(id)) kept.add(id);
	return {
		...data,
		nodes: data.nodes.filter((n) => kept.has(n.id)),
		links: data.links.filter((l) => kept.has(l.source) && kept.has(l.target)),
		splits: data.splits.map((p) => ({ ...p, ids: p.ids.filter((id) => kept.has(id)) })).filter((p) => p.ids.length > 1),
	};
};

export const MARK_OVERHANG = 2 * 0.2 * (1 - 0.35);

export const corner = (d: Node, n: number, right: boolean, bottom: boolean, inset = 0.35, step = 1.4) => {
	const r = d.h * 0.2;
	const x = (i: number) => (right ? d.x + d.w / 2 - r * inset - (n - 1 - i) * r * step : d.x - d.w / 2 + r * inset + i * r * step);
	const y = bottom ? d.y + d.h / 2 - r * inset : d.y - d.h / 2 + r * inset;
	return Array.from({ length: n }, (_, i) => ({ r, x: x(i), y }));
};

export const rulerLead = ({ name }: { name: string }) =>
	Math.max(...name.split('\n').map((line) => measure(line.toUpperCase(), 11, '600') + 0.14 * 11 * line.length)) + measure(' 0', 10) + PAD_X;
