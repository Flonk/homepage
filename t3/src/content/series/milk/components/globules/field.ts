export const FIELD = 30;
export const GLOBULES = 30;
export const MICELLES = 380;
const FOCUS = 0;
const DEPTH_OF_FIELD = 0.8;
export const SOFTEST = 2.6;
export const BIG = (() => {
	const r = 7;
	const a = -Math.PI / 5;
	const d = FIELD / 2 + r - 2.5;
	return { x: FIELD / 2 + Math.cos(a) * d, y: FIELD / 2 + Math.sin(a) * d, r, depth: 0.3 };
})();
export const defocus = (depth: number) => Math.min(1, Math.abs(depth - FOCUS) / DEPTH_OF_FIELD);

export type Globule = { x: number; y: number; r: number; depth: number; sprite?: HTMLCanvasElement };
export type Micelle = { x: number; y: number; r: number; depth: number };

export const random = (a: number, b: number) => a + Math.random() * (b - a);
export const diameter = () =>
	Math.min(9, Math.max(0.8, 3.5 * Math.exp(0.45 * Math.sqrt(-2 * Math.log(Math.random() || 1e-9)) * Math.cos(2 * Math.PI * Math.random()))));
