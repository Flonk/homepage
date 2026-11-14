import { maxChroma } from './lib/gamut';

export type SeriesLink = { href: string; part: string; title: string; pubDate: number };

export type SeriesCover =
	| { src: string; position?: string; ink?: boolean; backdrop?: string; credit?: string }
	| { tex: string; size?: string };

const RAINBOW = `linear-gradient(to right, ${Array.from({ length: 57 }, (_, i) => {
	const h = 25 + i * 5;
	return `oklch(0.7 ${(maxChroma('srgb', 0.7, h) * 0.98).toFixed(4)} ${h})`;
}).join(', ')})`;

export const BACKDROPS: Record<string, string> = { rainbow: RAINBOW };
