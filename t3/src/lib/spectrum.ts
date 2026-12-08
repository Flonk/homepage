import { coneResponse } from './cones';
import { rgbCss } from './rgb';

export const C_NM_PER_S = 2.99792458e17;

const RED_OUT = 820;
const VIOLET_OUT = 362;

const CIE_FIRST_NM = 380;
const CIE_LAST_NM = 780;
const CIE_STEP_NM = 5;
const CIE_XYZ: [number, number, number][] = [
	[0.001368, 0.000039, 0.00645],
	[0.002236, 0.000064, 0.01055],
	[0.004243, 0.00012, 0.02005],
	[0.00765, 0.000217, 0.03621],
	[0.01431, 0.000396, 0.06785],
	[0.02319, 0.00064, 0.1102],
	[0.04351, 0.00121, 0.2074],
	[0.07763, 0.00218, 0.3713],
	[0.13438, 0.004, 0.6456],
	[0.21477, 0.0073, 1.0391],
	[0.2839, 0.0116, 1.3856],
	[0.3285, 0.01684, 1.623],
	[0.34828, 0.023, 1.7471],
	[0.34806, 0.0298, 1.7826],
	[0.3362, 0.038, 1.7721],
	[0.3187, 0.048, 1.7441],
	[0.2908, 0.06, 1.6692],
	[0.2511, 0.0739, 1.5281],
	[0.19536, 0.09098, 1.2876],
	[0.1421, 0.1126, 1.0419],
	[0.09564, 0.13902, 0.81295],
	[0.05795, 0.1693, 0.6162],
	[0.03201, 0.20802, 0.46518],
	[0.0147, 0.2586, 0.3533],
	[0.0049, 0.323, 0.272],
	[0.0024, 0.4073, 0.2123],
	[0.0093, 0.503, 0.1582],
	[0.0291, 0.6082, 0.1117],
	[0.06327, 0.71, 0.07825],
	[0.1096, 0.7932, 0.05725],
	[0.1655, 0.862, 0.04216],
	[0.22575, 0.91485, 0.02984],
	[0.2904, 0.954, 0.0203],
	[0.3597, 0.9803, 0.0134],
	[0.43345, 0.99495, 0.00875],
	[0.51205, 1, 0.00575],
	[0.5945, 0.995, 0.0039],
	[0.6784, 0.9786, 0.00275],
	[0.7621, 0.952, 0.0021],
	[0.8425, 0.9154, 0.0018],
	[0.9163, 0.87, 0.00165],
	[0.9786, 0.8163, 0.0014],
	[1.0263, 0.757, 0.0011],
	[1.0567, 0.6949, 0.001],
	[1.0622, 0.631, 0.0008],
	[1.0456, 0.5668, 0.0006],
	[1.0026, 0.503, 0.00034],
	[0.9384, 0.4412, 0.00024],
	[0.85445, 0.381, 0.00019],
	[0.7514, 0.321, 0.0001],
	[0.6424, 0.265, 0.00005],
	[0.5419, 0.217, 0.00003],
	[0.4479, 0.175, 0.00002],
	[0.3608, 0.1382, 0.00001],
	[0.2835, 0.107, 0],
	[0.2187, 0.0816, 0],
	[0.1649, 0.061, 0],
	[0.1212, 0.04458, 0],
	[0.0874, 0.032, 0],
	[0.0636, 0.0232, 0],
	[0.04677, 0.017, 0],
	[0.0329, 0.01192, 0],
	[0.0227, 0.00821, 0],
	[0.01584, 0.005723, 0],
	[0.011359, 0.004102, 0],
	[0.0081109, 0.002929, 0],
	[0.0057903, 0.002091, 0],
	[0.0041095, 0.001484, 0],
	[0.0028993, 0.001047, 0],
	[0.0020492, 0.00074, 0],
	[0.00144, 0.00052, 0],
	[0.00099995, 0.0003611, 0],
	[0.00069008, 0.0002492, 0],
	[0.00047602, 0.0001719, 0],
	[0.0003323, 0.00012, 0],
	[0.00023483, 0.0000848, 0],
	[0.00016615, 0.00006, 0],
	[0.00011741, 0.0000424, 0],
	[0.000083075, 0.00003, 0],
	[0.000058707, 0.0000212, 0],
	[0.00004151, 0.00001499, 0],
];

export function spectralXyz(nm: number): [number, number, number] {
	const at = Math.min(CIE_LAST_NM, Math.max(CIE_FIRST_NM, nm));
	const x = (at - CIE_FIRST_NM) / CIE_STEP_NM;
	const i = Math.min(CIE_XYZ.length - 2, Math.floor(x));
	const t = x - i;
	const a = CIE_XYZ[i];
	const b = CIE_XYZ[i + 1];
	return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

type M3 = number[][];
const apply = (m: M3, v: number[]): [number, number, number] => [
	m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
	m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
	m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
];

const XYZ_TO_RGB: M3 = [
	[3.2404542, -1.5371385, -0.4985314],
	[-0.969266, 1.8760108, 0.041556],
	[0.0556434, -0.2040259, 1.0572252],
];

const XYZ_TO_LMS: M3 = [
	[0.38971, 0.68898, -0.07868],
	[-0.22981, 1.1834, 0.04641],
	[0, 0, 1],
];

const invert = (m: M3): M3 => {
	const [a, b, c] = m[0];
	const [d, e, f] = m[1];
	const [g, h, i] = m[2];
	const A = e * i - f * h;
	const B = -(d * i - f * g);
	const C = d * h - e * g;
	const det = a * A + b * B + c * C;
	return [
		[A, -(b * i - c * h), b * f - c * e],
		[B, a * i - c * g, -(a * f - c * d)],
		[C, -(a * h - b * g), a * e - b * d],
	].map((r) => r.map((v) => v / det));
};
const LMS_TO_XYZ = invert(XYZ_TO_LMS);

export type Vision = 'normal' | 'deuteranopia' | 'protanopia';

const RGB_TO_XYZ: M3 = [
	[0.4124564, 0.3575761, 0.1804375],
	[0.2126729, 0.7151522, 0.072175],
	[0.0193339, 0.119192, 0.9503041],
];

function drawnLinear(nm: number): [number, number, number] {
	const lin = apply(XYZ_TO_RGB, spectralXyz(nm));
	const r = Math.max(0, lin[0]);
	const g = Math.max(0, lin[1]);
	const b = Math.max(0, lin[2]);
	const top = Math.max(r, g, b, 1e-9);
	return [r / top, g / top, b / top];
}

const rgbToLms = (lin: number[]) => apply(XYZ_TO_LMS, apply(RGB_TO_XYZ, lin));
const lmsToRgb = (lms: number[]) => apply(XYZ_TO_RGB, apply(LMS_TO_XYZ, lms));

const planeThrough = (anchorNm: number, missing: 0 | 1) => {
	const a = rgbToLms(drawnLinear(anchorNm));
	const w = rgbToLms([1, 1, 1]);
	const n = [
		w[1] * a[2] - w[2] * a[1],
		w[2] * a[0] - w[0] * a[2],
		w[0] * a[1] - w[1] * a[0],
	];
	const keep = missing === 0 ? 1 : 0;
	return { missing, keep, from: -n[keep] / n[missing], s: -n[2] / n[missing] };
};

const PLANES = {
	deuteranopia: planeThrough(475, 1),
	protanopia: planeThrough(475, 0),
};

function throughDichromat(lin: number[], vision: Exclude<Vision, 'normal'>) {
	const lms = rgbToLms(lin);
	const p = PLANES[vision];
	const out: [number, number, number] = [lms[0], lms[1], lms[2]];
	out[p.missing] = p.from * lms[p.keep] + p.s * lms[2];
	return lmsToRgb(out);
}

const encode = (v: number) => {
	const c = Math.max(0, Math.min(1, v));
	return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
};

const decode = (v: number) => {
	const c = Math.max(0, Math.min(1, v));
	return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
};

export function wavelengthRgb(raw: number, vision: Vision = 'normal'): [number, number, number] {
	const drawn = drawnLinear(raw);
	const lin = vision === 'normal' ? drawn : throughDichromat(drawn, vision);

	let fade = 1;
	const nm = Math.min(780, Math.max(380, raw));
	if (nm < 420) fade = 0.3 + (0.7 * (nm - 380)) / 40;
	else if (nm > 700) fade = 0.3 + (0.7 * (780 - nm)) / 80;
	if (raw > 780) fade *= Math.max(0, (RED_OUT - raw) / (RED_OUT - 780));
	else if (raw < 380) fade *= Math.max(0, (raw - VIOLET_OUT) / (380 - VIOLET_OUT));

	return [
		Math.round(255 * encode(lin[0]) * fade),
		Math.round(255 * encode(lin[1]) * fade),
		Math.round(255 * encode(lin[2]) * fade),
	];
}

export function dichromatMatrix(vision: Exclude<Vision, 'normal'>): number[] {
	const p = PLANES[vision];
	const P: M3 = [
		[1, 0, 0],
		[0, 1, 0],
		[0, 0, 1],
	];
	P[p.missing] = [0, 0, 0];
	P[p.missing][p.keep] = p.from;
	P[p.missing][2] = p.s;
	const mm = (a: M3, b: M3): M3 =>
		a.map((row) => [0, 1, 2].map((j) => row[0] * b[0][j] + row[1] * b[1][j] + row[2] * b[2][j]));
	return mm(mm(XYZ_TO_RGB, LMS_TO_XYZ), mm(P, mm(XYZ_TO_LMS, RGB_TO_XYZ))).flat();
}

export function dimRgb(rgb: [number, number, number], keep: number): [number, number, number] {
	const k = Math.max(0, keep);
	return rgb.map((v) => Math.round(255 * encode(decode(v / 255) * k))) as [
		number,
		number,
		number,
	];
}

type Light = { nm: number; weight: number };

function unitPower(nm: number): number {
	const lin = apply(XYZ_TO_RGB, spectralXyz(nm));
	const top = Math.max(Math.max(0, lin[0]), Math.max(0, lin[1]), Math.max(0, lin[2]), 1e-9);
	return 1 / top;
}

export function mixRgb(lights: Light[]): [number, number, number] {
	let x = 0;
	let y = 0;
	let z = 0;
	for (const light of lights) {
		const c = spectralXyz(light.nm);
		const k = light.weight * unitPower(light.nm);
		x += c[0] * k;
		y += c[1] * k;
		z += c[2] * k;
	}
	const lin = apply(XYZ_TO_RGB, [x, y, z]);
	const r = Math.max(0, lin[0]);
	const g = Math.max(0, lin[1]);
	const b = Math.max(0, lin[2]);
	const top = Math.max(r, g, b, 1);
	return [
		Math.round(255 * encode(r / top)),
		Math.round(255 * encode(g / top)),
		Math.round(255 * encode(b / top)),
	];
}

function lightColumns(nm: number): { xyz: [number, number, number]; lms: [number, number, number] } {
	const k = unitPower(nm);
	const c = spectralXyz(nm);
	const cone = coneResponse(nm);
	return {
		xyz: [c[0] * k, c[1] * k, c[2] * k],
		lms: [cone[0] * k, cone[1] * k, cone[2] * k],
	};
}

function nullDirection(rows: number[][]): number[] | null {
	const m = rows.map((r) => [...r]);
	const n = m[0].length;
	const pivots: number[] = [];
	let row = 0;
	for (let c = 0; c < n && row < m.length; c++) {
		let best = 1e-12;
		let p = -1;
		for (let r = row; r < m.length; r++) {
			if (Math.abs(m[r][c]) > best) {
				best = Math.abs(m[r][c]);
				p = r;
			}
		}
		if (p < 0) continue;
		[m[row], m[p]] = [m[p], m[row]];
		const d = m[row][c];
		for (let k = 0; k < n; k++) m[row][k] /= d;
		for (let r = 0; r < m.length; r++) {
			if (r === row) continue;
			const f = m[r][c];
			for (let k = 0; k < n; k++) m[r][k] -= f * m[row][k];
		}
		pivots.push(c);
		row++;
	}
	const free = [...Array(n).keys()].find((c) => !pivots.includes(c));
	if (free === undefined) return null;
	const dir = new Array(n).fill(0);
	dir[free] = 1;
	pivots.forEach((c, i) => {
		dir[c] = -m[i][free];
	});
	return dir;
}

export function metamerLine(
	nms: number[],
	base: number[],
): { dir: number[]; lo: number; hi: number } {
	const columns = nms.map(lightColumns);
	const dir = nullDirection([0, 1, 2].map((i) => columns.map((c) => c.xyz[i])));
	if (!dir) return { dir: nms.map(() => 0), lo: 0, hi: 0 };

	let lo = -Infinity;
	let hi = Infinity;
	dir.forEach((d, i) => {
		if (Math.abs(d) < 1e-9) return;
		const bound = -(base[i] ?? 0) / d;
		if (d > 0) lo = Math.max(lo, bound);
		else hi = Math.min(hi, bound);
	});
	if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi <= lo) return { dir, lo: 0, hi: 0 };
	return { dir, lo, hi };
}

export function mixCones(lights: Light[]): [number, number, number] {
	let l = 0;
	let m = 0;
	let s = 0;
	for (const light of lights) {
		const k = light.weight * unitPower(light.nm);
		const c = coneResponse(light.nm);
		l += c[0] * k;
		m += c[1] * k;
		s += c[2] * k;
	}
	return [l, m, s];
}

function xyOf([X, Y, Z]: [number, number, number]): [number, number] {
	const sum = X + Y + Z || 1e-12;
	return [X / sum, Y / sum];
}

export function spectralXy(nm: number): [number, number] {
	return xyOf(spectralXyz(nm));
}

export const LOCUS_FIRST_NM = 380;
export const LOCUS_LAST_NM = 700;

export function chromaticityRgb(
	x: number,
	y: number,
): { rgb: [number, number, number]; inGamut: boolean } {
	if (y <= 1e-6) return { rgb: [0, 0, 0], inGamut: false };
	const lin = apply(XYZ_TO_RGB, [x / y, 1, (1 - x - y) / y]);
	const inGamut = lin[0] >= -1e-6 && lin[1] >= -1e-6 && lin[2] >= -1e-6;
	const r = Math.max(0, lin[0]);
	const g = Math.max(0, lin[1]);
	const b = Math.max(0, lin[2]);
	const top = Math.max(r, g, b, 1e-9);
	return {
		rgb: [
			Math.round(255 * encode(r / top)),
			Math.round(255 * encode(g / top)),
			Math.round(255 * encode(b / top)),
		],
		inGamut,
	};
}

export type GamutName = 'srgb' | 'p3' | 'rec2020';

export const GAMUTS: Record<
	GamutName,
	{ label: string; primaries: [number, number][]; white: [number, number] }
> = {
	srgb: {
		label: 'sRGB',
		primaries: [
			[0.64, 0.33],
			[0.3, 0.6],
			[0.15, 0.06],
		],
		white: [0.3127, 0.329],
	},
	p3: {
		label: 'Display P3',
		primaries: [
			[0.68, 0.32],
			[0.265, 0.69],
			[0.15, 0.06],
		],
		white: [0.3127, 0.329],
	},
	rec2020: {
		label: 'Rec. 2020',
		primaries: [
			[0.708, 0.292],
			[0.17, 0.797],
			[0.131, 0.046],
		],
		white: [0.3127, 0.329],
	},
};

export function insideGamut(x: number, y: number, name: GamutName): boolean {
	const p = GAMUTS[name].primaries;
	let sign = 0;
	for (let i = 0; i < 3; i++) {
		const [ax, ay] = p[i];
		const [bx, by] = p[(i + 1) % 3];
		const cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
		if (Math.abs(cross) < 1e-12) continue;
		const s = cross > 0 ? 1 : -1;
		if (sign === 0) sign = s;
		else if (s !== sign) return false;
	}
	return true;
}

export const CMYK_GAMUT: [number, number][] = [
	[0.1544, 0.2145],
	[0.1579, 0.2039],
	[0.1606, 0.1976],
	[0.1637, 0.1912],
	[0.1701, 0.1795],
	[0.1789, 0.1655],
	[0.1893, 0.1504],
	[0.2003, 0.1368],
	[0.4665, 0.2372],
	[0.4803, 0.2458],
	[0.5711, 0.3033],
	[0.6034, 0.324],
	[0.4399, 0.4959],
	[0.4297, 0.4994],
	[0.4192, 0.5029],
	[0.4055, 0.5069],
	[0.3889, 0.511],
	[0.3578, 0.5178],
	[0.3177, 0.5242],
	[0.2714, 0.5282],
	[0.2223, 0.5276],
	[0.2092, 0.4759],
	[0.1946, 0.4142],
	[0.1816, 0.3548],
	[0.1711, 0.3053],
	[0.1655, 0.2769],
	[0.1611, 0.2528],
	[0.1575, 0.2324],
];

export const CMYK_SOLIDS: { label: string; xy: [number, number] }[] = [
	{ label: 'C', xy: [0.1544, 0.2145] },
	{ label: 'B', xy: [0.2003, 0.1368] },
	{ label: 'M', xy: [0.4665, 0.2372] },
	{ label: 'R', xy: [0.6034, 0.324] },
	{ label: 'Y', xy: [0.4399, 0.4959] },
	{ label: 'G', xy: [0.2223, 0.5276] },
];

const reflectedLinear = (reflect: (nm: number) => number) => {
	const sum = [0, 0, 0];
	for (let nm = CIE_FIRST_NM; nm <= CIE_LAST_NM; nm += CIE_STEP_NM) {
		const xyz = spectralXyz(nm);
		const r = reflect(nm);
		sum[0] += xyz[0] * r;
		sum[1] += xyz[1] * r;
		sum[2] += xyz[2] * r;
	}
	return apply(XYZ_TO_RGB, sum);
};

const WHITE_LINEAR = reflectedLinear(() => 1);

export function reflectanceRgb(reflect: (nm: number) => number): [number, number, number] {
	const lin = reflectedLinear(reflect);
	return [0, 1, 2].map((i) => Math.round(255 * encode(lin[i] / WHITE_LINEAR[i]))) as [number, number, number];
}
