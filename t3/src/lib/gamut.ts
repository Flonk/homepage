export type Space = 'srgb' | 'p3' | 'rec2020';

type M3 = [number[], number[], number[]];

const mul = (m: M3, v: number[]): number[] => [
	m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
	m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
	m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
];

const matMul = (a: M3, b: M3): M3 =>
	[0, 1, 2].map((i) => [0, 1, 2].map((j) => a[i][0] * b[0][j] + a[i][1] * b[1][j] + a[i][2] * b[2][j])) as M3;

const invert = (m: M3): M3 => {
	const [[a, b, c], [d, e, f], [g, h, i]] = m;
	const A = e * i - f * h;
	const B = -(d * i - f * g);
	const C = d * h - e * g;
	const det = a * A + b * B + c * C;
	return [
		[A / det, -(b * i - c * h) / det, (b * f - c * e) / det],
		[B / det, (a * i - c * g) / det, -(a * f - c * d) / det],
		[C / det, -(a * h - b * g) / det, (a * e - b * d) / det],
	];
};

const RGB_TO_XYZ: Record<Space, M3> = {
	srgb: [
		[0.4123907993, 0.3575843394, 0.1804807884],
		[0.2126390059, 0.7151686788, 0.0721923154],
		[0.0193308187, 0.1191947798, 0.9505321522],
	],
	p3: [
		[0.4865709486, 0.2656676932, 0.1982172852],
		[0.2289745641, 0.6917385218, 0.0792869141],
		[0.0, 0.0451133819, 1.0439443689],
	],
	rec2020: [
		[0.6369580483, 0.1446169036, 0.1688809752],
		[0.262700212, 0.6779980715, 0.0593017165],
		[0.0, 0.028072693, 1.0609850577],
	],
};

const XYZ_TO_LMS: M3 = [
	[0.8189330101, 0.3618667424, -0.1288597137],
	[0.0329845436, 0.9293118715, 0.0361456387],
	[0.0482003018, 0.2643662691, 0.633851707],
];

const LMS_TO_LAB: M3 = [
	[0.2104542553, 0.793617785, -0.0040720468],
	[1.9779984951, -2.428592205, 0.4505937099],
	[0.0259040371, 0.7827717662, -0.808675766],
];

const LAB_TO_LMS = invert(LMS_TO_LAB);
const LMS_TO_XYZ = invert(XYZ_TO_LMS);

const TO_LMS = {} as Record<Space, M3>;
const FROM_LMS = {} as Record<Space, M3>;
const CROSS = {} as Record<string, M3>;
for (const from of Object.keys(RGB_TO_XYZ) as Space[]) {
	TO_LMS[from] = matMul(XYZ_TO_LMS, RGB_TO_XYZ[from]);
	FROM_LMS[from] = matMul(invert(RGB_TO_XYZ[from]), LMS_TO_XYZ);
	for (const to of Object.keys(RGB_TO_XYZ) as Space[]) {
		CROSS[`${from}>${to}`] = matMul(invert(RGB_TO_XYZ[to]), RGB_TO_XYZ[from]);
	}
}

export const encode = (v: number) =>
	v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;

export const decode = (v: number) =>
	v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);

export function linearToOklab(space: Space, lin: number[]): [number, number, number] {
	return mul(
		LMS_TO_LAB,
		mul(TO_LMS[space], lin).map(Math.cbrt),
	) as [number, number, number];
}

function oklabToLinear(space: Space, L: number, a: number, b: number): number[] {
	return mul(
		FROM_LMS[space],
		mul(LAB_TO_LMS, [L, a, b]).map((v) => v * v * v),
	);
}

function convertLinear(from: Space, to: Space, lin: number[]): number[] {
	return from === to ? lin : mul(CROSS[`${from}>${to}`], lin);
}

const EPS = 1e-4;

const inGamut = (lin: number[]) => lin.every((v) => v >= -EPS && v <= 1 + EPS);

export function maxChroma(space: Space, L: number, h: number, ceiling = 0.5): number {
	const rad = (h * Math.PI) / 180;
	const at = (c: number) => oklabToLinear(space, L, c * Math.cos(rad), c * Math.sin(rad));
	if (inGamut(at(ceiling))) return ceiling;
	let lo = 0;
	let hi = ceiling;
	for (let i = 0; i < 22; i++) {
		const mid = (lo + hi) / 2;
		if (inGamut(at(mid))) lo = mid;
		else hi = mid;
	}
	return lo;
}

export function toDisplay(from: Space, display: Space, lin: number[]): [number, number, number] {
	let conv = convertLinear(from, display, lin);
	if (!inGamut(conv)) {
		const [L, a, b] = linearToOklab(from, lin);
		const h = (Math.atan2(b, a) * 180) / Math.PI;
		const c = maxChroma(display, L, h, Math.hypot(a, b));
		const rad = (h * Math.PI) / 180;
		conv = oklabToLinear(display, L, c * Math.cos(rad), c * Math.sin(rad));
	}
	return conv.map((v) => encode(Math.min(1, Math.max(0, v)))) as [number, number, number];
}

export function oklchCss(
	space: Space,
	display: Space,
	L: number,
	C: number,
	h: number,
): string {
	const rad = (h * Math.PI) / 180;
	const [r, g, b] = toDisplay(
		space,
		display,
		oklabToLinear(space, L, C * Math.cos(rad), C * Math.sin(rad)),
	);
	return display === 'srgb'
		? `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)})`
		: `color(display-p3 ${r.toFixed(4)} ${g.toFixed(4)} ${b.toFixed(4)})`;
}

export const SPACE_LABEL: Record<Space, string> = {
	srgb: 'sRGB',
	p3: 'Display P3',
	rec2020: 'Rec.2020',
};

export const SPACE_INK: Record<Space, string> = {
	srgb: '#ffffff',
	p3: '#ffd166',
	rec2020: '#7fd1ff',
};
