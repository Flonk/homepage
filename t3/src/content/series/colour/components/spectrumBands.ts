import { wavelengthRgb } from '../../../../lib/spectrum';
import type { Rgb } from '../../../../lib/rgb';

export const VISIBLE_NM: [number, number] = [380, 780];
export const INFRARED_TINT: Rgb = [0x5c, 0x3a, 0x33];
export const ULTRAVIOLET_TINT: Rgb = [0x45, 0x35, 0x69];

const EDGE_FADE = 0.12;

export function bandRgb(nm: number): Rgb {
	const [lo, hi] = VISIBLE_NM;
	if (nm < lo) return ULTRAVIOLET_TINT;
	if (nm > hi) return INFRARED_TINT;
	const t = (nm - lo) / (hi - lo);
	const d = Math.min(t, 1 - t) / EDGE_FADE;
	const k = d >= 1 ? 1 : d * d * (3 - 2 * d);
	const edge = t < 0.5 ? ULTRAVIOLET_TINT : INFRARED_TINT;
	const lit = wavelengthRgb(nm);
	return edge.map((e, i) => Math.round(e + (lit[i] - e) * k)) as Rgb;
}
