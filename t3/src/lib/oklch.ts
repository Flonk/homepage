import { parseHex, rgbCss, type Rgb } from './rgb';

type M3 = [number[], number[], number[]];

const mul = (m: M3, v: number[]) =>
	m.map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2]);

const RGB_TO_LMS: M3 = [
	[0.4122214708, 0.5363325363, 0.0514459929],
	[0.2119034982, 0.6806995451, 0.1073969566],
	[0.0883024619, 0.2817188376, 0.6299787005],
];

const LMS_TO_RGB: M3 = [
	[4.0767416621, -3.3077115913, 0.2309699292],
	[-1.2684380046, 2.6097574011, -0.3413193965],
	[-0.0041960863, -0.7034186147, 1.7076147022],
];

const LMS_TO_LAB: M3 = [
	[0.2104542553, 0.793617785, -0.0040720468],
	[1.9779984951, -2.428592205, 0.4505937099],
	[0.0259040371, 0.7827717662, -0.808675766],
];

const LAB_TO_LMS: M3 = [
	[1, 0.3963377774, 0.2158037573],
	[1, -0.1055613458, -0.0638541728],
	[1, -0.0894841775, -1.291485548],
];

const encode = (v: number) =>
	v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;

const decode = (v: number) =>
	v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);

function labToLinear(L: number, a: number, b: number): number[] {
	const lms = mul(LAB_TO_LMS, [L, a, b]);
	return mul(
		LMS_TO_RGB,
		lms.map((v) => v * v * v),
	);
}

function rgbToOklab(r: number, g: number, b: number): [number, number, number] {
	const lms = mul(RGB_TO_LMS, [r, g, b]);
	return mul(
		LMS_TO_LAB,
		lms.map((v) => Math.cbrt(v)),
	) as [number, number, number];
}

const EPS = 1e-4;

const inSrgb = (lin: number[]) => lin.every((v) => v >= -EPS && v <= 1 + EPS);

export function fitChroma(l: number, c: number, h: number): number {
	const rad = (h * Math.PI) / 180;
	const at = (chroma: number) =>
		labToLinear(l, chroma * Math.cos(rad), chroma * Math.sin(rad));
	if (inSrgb(at(c))) return c;
	let lo = 0;
	let hi = c;
	for (let i = 0; i < 24; i++) {
		const mid = (lo + hi) / 2;
		if (inSrgb(at(mid))) lo = mid;
		else hi = mid;
	}
	return lo;
}

export function oklchCss(l: number, c: number, h: number): string {
	return rgbCss(oklchRgb(l, c, h));
}

export function oklchRgb(l: number, c: number, h: number): Rgb {
	const rad = (h * Math.PI) / 180;
	const fitted = fitChroma(l, c, h);
	const lin = labToLinear(l, fitted * Math.cos(rad), fitted * Math.sin(rad));
	return lin.map((v) => Math.round(255 * encode(Math.min(1, Math.max(0, v))))) as Rgb;
}

export function shades(
	steps: number,
	{ from, to, chroma, hue }: { from: number; to: number; chroma: number; hue: number },
): { l: number; c: number; css: string; rgb: Rgb }[] {
	return Array.from({ length: steps }, (_, i) => {
		const l = steps === 1 ? from : from + ((to - from) * i) / (steps - 1);
		const rgb = oklchRgb(l, chroma, hue);
		return { l, c: fitChroma(l, chroma, hue), css: rgbCss(rgb), rgb };
	});
}

export function lighten(css: string, by: number): string {
	const rgb = parseHex(css);
	return rgb ? rgbCss(lightenRgb(rgb, by)) : css;
}

export function lightenRgb(rgb: Rgb, by: number): Rgb {
	const lin = rgb.map((v) => decode(v / 255)) as Rgb;
	const [l, a, b] = rgbToOklab(lin[0], lin[1], lin[2]);
	const c = Math.hypot(a, b);
	const h = (Math.atan2(b, a) * 180) / Math.PI;
	const lifted = Math.min(1, Math.max(0, l + by * (1 - l)));
	const [r, g, bb] = oklchCss(lifted, c, h).match(/\d+/g)!.map(Number);
	return [r, g, bb];
}
