import { shownAt, type Pen } from '../render/canvas';
import { SHOWN } from '../settings';
import type { Hero } from '../layout/types';
import type { Drawing, HeroPainter } from './types';

export const makeHeroPainter = (G: Drawing): HeroPainter => {
	const { colours } = G.appearance;
	const ring = (g: Pen, h: Hero) => {
		g.beginPath();
		g.arc(h.x, h.y, h.r, 0, Math.PI * 2);
	};
	const drawHero = (g: Pen, h: Hero, s: number) => {
		ring(g, h);
		g.fillStyle = colours.pill;
		g.fill();
		let whole = true;
		const seen = shownAt(2 * h.r, s, SHOWN.photo);
		const im = seen && h.cheese.image ? G.appearance.imageOf(h.cheese.image.src) : null;
		if (im) {
			const crop = Math.min(im.naturalWidth, im.naturalHeight);
			g.save();
			ring(g, h);
			g.clip();
			g.drawImage(im, (im.naturalWidth - crop) / 2, (im.naturalHeight - crop) / 2, crop, crop, h.x - h.r, h.y - h.r, 2 * h.r, 2 * h.r);
			g.restore();
		} else if (seen) whole = false;
		ring(g, h);
		g.lineWidth = Math.max(1 / s, h.r * 0.03);
		g.strokeStyle = colours.rim;
		g.stroke();
		return whole;
	};
	const heroAt = (x: number, y: number) => G.layout.heroes.find((h) => Math.hypot(x - h.x, y - h.y) <= h.r) ?? null;
	return { drawHero, heroAt };
};
