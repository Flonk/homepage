import { converter, formatHex } from 'culori';
import { lighten } from '../../lib/oklch';

export const LIFT = 0.2;

const toRgb = converter('rgb');
const hueHex = (deg: number) => formatHex(toRgb({ mode: 'hsl', h: deg, s: 1, l: 0.5 })!);
const HUES = Array.from({ length: 25 }, (_, i) => i * 15);

export const HUE_RAMP = `linear-gradient(to right, ${HUES.map(hueHex).join(', ')})`;
export const HUE_EDGE = `linear-gradient(to right, ${HUES.map((d) => lighten(hueHex(d), LIFT)).join(', ')})`;

const PAGE = '#100e0a';
export const REST_ON_PAGE = formatHex({
	mode: 'rgb',
	...(([r, g, b]) => ({ r, g, b }))(
		[1, 3, 5].map((i) => 0.16 + 0.84 * (parseInt(PAGE.slice(i, i + 2), 16) / 255)) as [
			number,
			number,
			number,
		],
	),
});
export const BED_EDGE = lighten(REST_ON_PAGE, LIFT);
