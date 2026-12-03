import type { Processing, Chip } from '../schema';
import { MONO } from '../client/base';
import { chip, card, drawCard, CARD, type Card } from './ProcessingStep';
import { font, type Paint, type Pen } from './canvas';

export const page = (p: Processing) => ({ holds: p.steps.map(chip), ...(p.steps.some((h) => h.type === 'ferment') && { fermented: true as const }) });

export type Strip = { w: number; h: number; cards: Card[]; joins: { x: number; y: number }[]; down?: boolean };
export const upright = (laid: Strip, f: number): Strip => {
	const w = Math.max(0, ...laid.cards.map((c) => c.w));
	const out: Strip = { w, h: 0, cards: [], joins: [], down: true };
	laid.cards.forEach((c, i) => {
		if (i) {
			out.joins.push({ x: w / 2, y: out.h + (CARD.gap * f) / 2 });
			out.h += CARD.gap * f;
		}
		out.cards.push({ ...c, x: (w - c.w) / 2, y: out.h });
		out.h += c.h;
	});
	return out;
};
export const strip = (chips: Chip[], f: number): Strip => {
	const laid: Strip = { w: 0, h: 0, cards: [], joins: [] };
	let x = 0;
	chips.forEach((c, i) => {
		const one = card(c, f);
		if (i) {
			laid.joins.push({ x: x + (CARD.gap * f) / 2, y: 0 });
			x += CARD.gap * f;
		}
		one.x = x;
		laid.cards.push(one);
		x += one.w;
		laid.h = Math.max(laid.h, one.h);
	});
	laid.w = x;
	for (const c of laid.cards) c.y = (laid.h - c.h) / 2;
	for (const j of laid.joins) j.y = laid.h / 2;
	return laid;
};
export const drawStrip = (g: Pen, laid: Strip, left: number, top: number, f: number, paint: Paint) => {
	for (const c of laid.cards) drawCard(g, c, left + c.x, top + c.y, f, paint);
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	g.fillStyle = paint.ink.ground;
	g.font = font(CARD.said * f, '700', MONO());
	for (const j of laid.joins) g.fillText(laid.down ? '↓' : '→', left + j.x, top + j.y + 1 / paint.s);
};
