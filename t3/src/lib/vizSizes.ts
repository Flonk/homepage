export type VizSize = {
	name: string;
	tier: string;
	edge?: string;
	query: string;
	width: number;
	height: number;
	seen: string;
	content?: number;
};

export const VIZ_CONTENT = 1000;
export const VIZ_FRAME = 4;
const box = (width: number, height: number) => ({ width: width + 2 * VIZ_FRAME, height: height + 2 * VIZ_FRAME });
export const contentOf = (s: VizSize) => s.content ?? VIZ_CONTENT;

const COMPACT = '(width <= 30rem)';
const COMPACT_TALL = '(width <= 30rem) and (aspect-ratio < 1)';
const ULTRAWIDE = '((aspect-ratio >= 3/2) and (height < 15rem)) or style(--fit: ultrawide)';
const ULTRATALL = '(aspect-ratio <= 1/3) or style(--fit: ultratall)';
const TALL = '(aspect-ratio < 1)';

export const VIZ_SIZES: VizSize[] = [
	{ name: 'regular', tier: 'regular', query: 'default', width: 1400, height: 400, seen: 'desktop, tablet upright' },
	{ name: 'regular · 1px past compact', tier: 'regular', edge: 'narrowest', query: 'default', ...box(481, 481), seen: 'big phone upright (Pixel 9 Pro: 494×455 box, 486×447 inside)' },
	{ name: 'regular · at ultrawide', tier: 'regular', edge: 'shortest', query: 'default', ...box(1392, 240), seen: 'short desktop window' },

	{ name: 'compact', tier: 'compact', query: COMPACT, width: 382, height: 367, seen: 'phone upright, phone on its side' },
	{ name: 'compact · at regular', tier: 'compact', edge: 'widest', query: COMPACT, ...box(480, 480), seen: 'phone just under the regular cut' },
	{ name: 'compact · small phone', tier: 'compact', edge: 'smallest', query: COMPACT, width: 280, height: 280, seen: 'small phone upright' },
	{ name: 'compact · at ultrawide', tier: 'compact', edge: 'shortest', query: COMPACT, ...box(480, 240), seen: 'phone on its side, short viz' },

	{ name: 'regular tall', tier: 'regular tall', query: TALL, width: 560, height: 860, seen: 'tablet on its side' },
	{ name: 'regular tall · 1px past compact', tier: 'regular tall', edge: 'narrowest', query: TALL, ...box(481, 482), seen: 'big phone, barely tall viz' },
	{ name: 'regular tall · at ultratall', tier: 'regular tall', edge: 'tallest', query: TALL, ...box(481, 1442), seen: 'big phone, very tall viz' },

	{ name: 'compact tall', tier: 'compact tall', query: COMPACT_TALL, width: 300, height: 460, seen: 'phone, tall viz' },
	{ name: 'compact tall · at regular', tier: 'compact tall', edge: 'widest', query: COMPACT_TALL, ...box(480, 481), seen: 'phone, barely tall viz' },
	{ name: 'compact tall · at ultratall', tier: 'compact tall', edge: 'tallest', query: COMPACT_TALL, ...box(280, 839), seen: 'small phone, very tall viz' },

	{ name: 'ultrawide', tier: 'ultrawide', query: ULTRAWIDE, width: 1000, height: 200, seen: 'short desktop window, phone on its side', content: 700 },
	{ name: 'ultratall', tier: 'ultratall', query: ULTRATALL, width: 180, height: 560, seen: 'narrow column' },
];

export const VIZ_ROWS: string[][] = [
	['regular'],
	['regular · 1px past compact', 'regular · at ultrawide'],
	['compact', 'compact · at regular', 'compact · small phone'],
	['compact · at ultrawide', 'ultrawide'],
	['regular tall', 'regular tall · 1px past compact', 'regular tall · at ultratall'],
	['compact tall', 'compact tall · at regular', 'compact tall · at ultratall', 'ultratall'],
];
