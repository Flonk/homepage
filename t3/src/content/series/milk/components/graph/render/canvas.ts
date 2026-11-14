import { measure, SANS } from '../client/base';
import { SHOWN } from '../settings';
import { boxShadow } from './shadows';

export type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type Ink = Record<string, string>;
export type Paint = { ink: Ink; s: number; px: number; on: boolean };

export const font = (px: number, face = '400', family = SANS()) => `${face} ${px}px ${family}`;
export const roundRect = (g: Pen, x: number, y: number, w: number, h: number, r: number | number[]) => {
	g.beginPath();
	g.roundRect(x, y, w, h, r);
};
let deciding: { s: number; from: number; to: number } | null = null;
export const shownAt = (px: number, s: number, least: number = SHOWN.text) => {
	if (!deciding) return px * s >= least;
	const at = least / px;
	if (at <= deciding.s) deciding.from = Math.max(deciding.from, at);
	else deciding.to = Math.min(deciding.to, at);
	return px * deciding.s >= least;
};
export const decidedAt = <T,>(s: number, draw: () => T) => {
	deciding = { s, from: 0, to: Infinity };
	try {
		return { drawn: draw(), from: deciding.from, to: deciding.to };
	} finally {
		deciding = null;
	}
};
export const pillBody = (g: Pen, x: number, y: number, w: number, h: number, r: number | number[], ink: Ink, px: number) => {
	if (h * px >= 16) boxShadow(g, x, y, w, h, r, px, h * 0.1 * px, h * 0.04 * px, 'rgb(0 0 0 / 0.12)');
	roundRect(g, x, y, w, h, r);
	g.fillStyle = ink.pill;
	g.fill();
};

const broken = new Map<string, string[]>();
export const wrap = (said: string, wide: number, px: number, face: string, family?: string) => {
	const key = `${family}${face}${wide}/${px}${said}`;
	const kept = broken.get(key);
	if (kept) return kept;
	const out: string[] = [];
	for (const given of said.split('\n')) {
		let at = '';
		for (const word of given.split(' ')) {
			const tried = at ? `${at} ${word}` : word;
			if (at && measure(tried, px, face, family) > wide) {
				out.push(at);
				at = word;
			} else at = tried;
		}
		out.push(at);
	}
	broken.set(key, out);
	return out;
};
