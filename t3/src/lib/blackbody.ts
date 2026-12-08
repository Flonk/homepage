import { spectralXyz } from './spectrum';

export type Rgb = [number, number, number];

function integratedXy(kelvin: number): [number, number] {
	let X = 0;
	let Y = 0;
	let Z = 0;
	for (let nm = 380; nm <= 780; nm += 5) {
		const p = planck(nm, kelvin);
		const [x, y, z] = spectralXyz(nm);
		X += p * x;
		Y += p * y;
		Z += p * z;
	}
	const sum = X + Y + Z;
	return [X / sum, Y / sum];
}

export function blackbodyXy(kelvin: number): [number, number] {
	if (kelvin < 1667) return integratedXy(kelvin);
	const t = Math.min(25000, Math.max(1667, kelvin));
	const x =
		t <= 4000
			? -0.2661239e9 / t ** 3 - 0.2343589e6 / t ** 2 + 0.8776956e3 / t + 0.17991
			: -3.0258469e9 / t ** 3 + 2.1070379e6 / t ** 2 + 0.2226347e3 / t + 0.24039;
	const y =
		t <= 2222
			? -1.1063814 * x ** 3 - 1.3481102 * x ** 2 + 2.18555832 * x - 0.20219683
			: t <= 4000
				? -0.9549476 * x ** 3 - 1.37418593 * x ** 2 + 2.09137015 * x - 0.16748867
				: 3.081758 * x ** 3 - 5.8733867 * x ** 2 + 3.75112997 * x - 0.37001483;
	return [x, y];
}

export function xyLinearRgb([x, y]: [number, number]): Rgb {
	const X = x / y;
	const Z = (1 - x - y) / y;
	return [
		3.2404542 * X - 1.5371385 - 0.4985314 * Z,
		-0.969266 * X + 1.8760108 + 0.041556 * Z,
		0.0556434 * X - 0.2040259 + 1.0572252 * Z,
	];
}

export function blackbodyLinearRgb(kelvin: number): Rgb {
	return xyLinearRgb(blackbodyXy(kelvin));
}

export function linearRgbXy([r, g, b]: Rgb): [number, number] {
	const X = 0.4124564 * r + 0.3575761 * g + 0.1804375 * b;
	const Y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b;
	const Z = 0.0193339 * r + 0.119192 * g + 0.9503041 * b;
	const sum = X + Y + Z;
	return [X / sum, Y / sum];
}

const toUv = ([x, y]: [number, number]): [number, number] => {
	const d = -2 * x + 12 * y + 3;
	return [(4 * x) / d, (6 * y) / d];
};

const fromUv = ([u, v]: [number, number]): [number, number] => {
	const d = 2 * u - 8 * v + 4;
	return [(3 * u) / d, (2 * v) / d];
};

export const TINT_DUV = 0.02;

export function lightXy(kelvin: number, tint = 0): [number, number] {
	const onLocus = blackbodyXy(kelvin);
	if (!tint) return onLocus;
	const [u, v] = toUv(onLocus);
	const [ua, va] = toUv(blackbodyXy(kelvin - 10));
	const [ub, vb] = toUv(blackbodyXy(kelvin + 10));
	const len = Math.hypot(ub - ua, vb - va) || 1;
	const shift = (tint / 100) * TINT_DUV;
	return fromUv([u + ((vb - va) / len) * shift, v - ((ub - ua) / len) * shift]);
}

export const NEUTRAL_KELVIN = 6500;

export function whiteBalanceGains(kelvin: number, tint = 0): Rgb {
	const light = xyLinearRgb(lightXy(kelvin, tint));
	const neutral = blackbodyLinearRgb(NEUTRAL_KELVIN);
	const gains = light.map((v, i) => neutral[i] / v) as Rgb;
	const luminance = 0.2126 * gains[0] + 0.7152 * gains[1] + 0.0722 * gains[2];
	return gains.map((g) => g / luminance) as Rgb;
}

export const WIEN_NM_K = 2.897771955e6;

export function planck(nm: number, kelvin: number): number {
	const m = nm * 1e-9;
	return 1 / (m ** 5 * Math.expm1(0.014387769 / (m * kelvin)));
}

export function blackbodyRgb(kelvin: number): Rgb {
	const lin = blackbodyLinearRgb(kelvin).map((v) => Math.max(0, v));
	const peak = Math.max(...lin);
	const encode = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
	return lin.map((v) => Math.round(255 * encode(v / peak))) as Rgb;
}

export function blackbodyCss(kelvin: number): string {
	const [r, g, b] = blackbodyRgb(kelvin);
	return `rgb(${r} ${g} ${b})`;
}

function visibleLuminance(kelvin: number): number {
	let y = 0;
	for (let nm = 380; nm <= 780; nm += 5) y += planck(nm, kelvin) * spectralXyz(nm)[1];
	return y || 0;
}

export const GLOW_EXPOSED_AT = 1500;
export const GLOW_CONTRAST = 0.25;

export function blackbodyGlowRgb(kelvin: number): Rgb {
	const lin = blackbodyLinearRgb(Math.max(500, kelvin)).map((v) => Math.max(0, v));
	const peak = Math.max(...lin) || 1;
	const exposure = (visibleLuminance(kelvin) / visibleLuminance(GLOW_EXPOSED_AT)) ** GLOW_CONTRAST;
	const encode = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
	return lin.map((v) => Math.round(255 * encode(1 - Math.exp(-(v / peak) * exposure)))) as Rgb;
}
