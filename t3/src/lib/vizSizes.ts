export type VizSize = {
	name: string;
	query: string;
	width: number;
	height: number;
	seen: string;
	content?: number;
};

export const VIZ_CONTENT = 1000;
export const contentOf = (s: VizSize) => s.content ?? VIZ_CONTENT;

export const VIZ_SIZES: VizSize[] = [
	{ name: 'compact', query: '(width <= 30rem)', width: 382, height: 367, seen: 'phone upright, phone on its side' },
	{ name: 'compact tall', query: '(width <= 30rem) and (aspect-ratio < 1)', width: 300, height: 460, seen: 'phone, tall viz' },
	{ name: 'ultrawide', query: '((aspect-ratio >= 3/2) and (height < 15rem)) or style(--fit: ultrawide)', width: 1000, height: 200, seen: 'short desktop window, phone on its side', content: 700 },
	{ name: 'ultratall', query: '(aspect-ratio <= 1/3) or style(--fit: ultratall)', width: 180, height: 560, seen: 'narrow column' },
	{ name: 'regular', query: 'default', width: 1400, height: 400, seen: 'desktop, tablet upright' },
	{ name: 'regular tall', query: '(aspect-ratio < 1)', width: 560, height: 860, seen: 'tablet on its side' },
];
