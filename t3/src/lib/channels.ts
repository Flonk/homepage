import { maxChroma, oklchCss as spaceCss, type Space } from './gamut';
import { lighten, lightenRgb } from './oklch';
import { rgbCss, type Rgb } from './rgb';

export type { Space };

export type Model = 'rgb' | 'hsl' | 'oklch';
export type Triple = [number, number, number];

type Channel = {
	name: string;
	letter: string;
	min: number;
	max: number;
	step: number;
};

const LIFT = 0.2;

const hslRgb = (h: number, s: number, l: number): Rgb => {
	const f = (n: number) => {
		const k = (n + h / 30) % 12;
		const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
		return Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
	};
	return [f(0), f(8), f(4)];
};

const RGB_TINT = ['#f16d6d', '#7bd88f', '#6d9bf1'];

export const CHANNELS: Record<Model, Channel[]> = {
	rgb: [
		{ name: 'Red', letter: 'R', min: 0, max: 255, step: 1 },
		{ name: 'Green', letter: 'G', min: 0, max: 255, step: 1 },
		{ name: 'Blue', letter: 'B', min: 0, max: 255, step: 1 },
	],
	hsl: [
		{ name: 'Hue', letter: 'H', min: 0, max: 360, step: 1 },
		{ name: 'Saturation', letter: 'S', min: 0, max: 100, step: 1 },
		{ name: 'Lightness', letter: 'L', min: 0, max: 100, step: 1 },
	],
	oklch: [
		{ name: 'Lightness', letter: 'L', min: 0, max: 1, step: 0.001 },
		{ name: 'Chroma', letter: 'C', min: 0, max: 0.4, step: 0.001 },
		{ name: 'Hue', letter: 'H', min: 0, max: 360, step: 1 },
	],
};

const gradient = (stops: number, at: (t: number) => string) =>
	`linear-gradient(to top, ${Array.from({ length: stops + 1 }, (_, i) => at(i / stops)).join(', ')})`;

const pair = (stops: number, at: (t: number, lift: number) => string) => ({
	backdrop: gradient(stops, (t) => at(t, 0)),
	edge: gradient(stops, (t) => at(t, LIFT)),
	lit: at(1, LIFT),
});

const oklchStop = (space: Space, l: number, c: number, h: number, lift: number) => {
	const lit = l + lift * (1 - l);
	return spaceCss(space, 'srgb', lit, Math.min(c, maxChroma(space, lit, h)), h);
};

const hslStop = (h: number, s: number, l: number, lift: number) =>
	rgbCss(lift ? lightenRgb(hslRgb(h, s, l), lift) : hslRgb(h, s, l));

export function ramps(
	model: Model,
	[a, b, c]: Triple,
	space: Space = 'srgb',
): { backdrop: string; edge: string; lit: string }[] {
	if (model === 'rgb') {
		return RGB_TINT.map((tint) => ({
			backdrop: `linear-gradient(to top, #000000, ${tint})`,
			edge: `linear-gradient(to top, ${lighten('#000000', LIFT)}, ${lighten(tint, LIFT)})`,
			lit: lighten(tint, LIFT),
		}));
	}

	if (model === 'hsl') {
		const [h, s, l] = [a, b, c];
		return [
			pair(24, (t, lift) => hslStop(t * 360, 100, 50, lift)),
			pair(12, (t, lift) => hslStop(h, t * 100, l, lift)),
			pair(12, (t, lift) => hslStop(h, s, t * 100, lift)),
		];
	}

	const [L, C, H] = [a, b, c];
	return [
		pair(12, (t, lift) => oklchStop(space, t, C, H, lift)),
		pair(12, (t, lift) => oklchStop(space, L, t * 0.4, H, lift)),
		pair(24, (t, lift) => oklchStop(space, L, C, t * 360, lift)),
	];
}

export function chromaLimit([L, , H]: Triple, space: Space = 'srgb'): number {
	return maxChroma(space, L, H);
}

export function swatchCss([L, C, H]: Triple, space: Space = 'srgb') {
	return {
		fill: oklchStop(space, L, C, H, 0),
		edge: oklchStop(space, L, C, H, LIFT),
	};
}

export function markInk([L]: Triple): string {
	return L > 0.6 ? '#000000' : '#ffffff';
}
