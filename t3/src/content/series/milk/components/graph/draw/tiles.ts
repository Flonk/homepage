import type { Arrow } from '../client/base';
import type { Box } from '../layout';
import { decidedAt, type Pen } from '../render/canvas';
import { makeGrid } from './grid';
import type { Drawing, Sprite, Tiles } from './types';

// A tile's side, in the screen's pixels; and the border of the picture round it, drawn too, so tiles side by side meet without a seam.
const TILE = 512;
const GUTTER = 2;
// So many tiles kept at most: on a touch screen, whose graphics card has little room, fewer.
const touch = matchMedia('(pointer: coarse)');
const MOST_TILES = touch.matches ? 40 : 160;
// How far up or down the zooms a missing tile looks for one to stand in for it.
const COARSER = 4;
// A tile with a photograph or flag not yet in, drawn again no sooner than this, in ms.
const RETRY = 1000;
/* Drawing a tile keeps the graphics card busy past the frame it is drawn
   in, and a touch arriving meanwhile waits on it. So tiles are drawn only
   once no finger is down and the picture has been still a while, and a
   little apart, so frames get shown between them; in ms. */
const STILL_FOR = touch.matches ? 300 : 120;
const APART = touch.matches ? 90 : 0;

type Tile = { level: number; ix: number; iy: number; bitmap: ImageBitmap; from: number; to: number; whole: boolean; drawnAt: number; used: number };
type Wanted = { level: number; ix: number; iy: number; rank: number };
// What a tile is drawn from: an arrow, milk, or a sprite.
type Part = { arrow: Arrow } | { milk: true } | { sprite: Sprite };

/*
 * The picture cut into tiles, as a map is: at each zoom to a doubling, a
 * grid of square tiles, each drawn once, plain (nothing lit or selected),
 * from only what lies over it, and kept. A frame stamps the few tiles in
 * sight, however much is in them, rather than drawing every pill, mark
 * and arrow afresh: on a phone, a busy stretch of the graph is thousands
 * of those, and the graphics card cannot keep up.
 *
 * A tile not drawn yet is stood in for by the same stretch of another,
 * coarser or finer, or of the overview, a little soft, until it is: drawn
 * when the page has nothing else to do, never while the picture moves,
 * those in sight first, nearest the middle, then those round them and the
 * coarser ones under them, for zooming out. What shows in a tile is
 * decided at the zoom it is seen at (see decidedAt): seen at a zoom it
 * does not hold for, it is drawn again.
 */
export const makeTiles = (G: Drawing, arrows: { setArrowStroke(g: Pen, s: number): void; fillArrow(g: Pen, a: Arrow, colour: string): void }, overview: () => { image: ImageBitmap; scale: number } | null): Tiles => {
	const { layout, viewport, highlight, pillPainter, sprites } = G;
	const colours = G.appearance.colours;
	const framed = viewport.framedBox;
	const bounds: Box = { x0: framed.x, y0: framed.y, x1: framed.x + framed.width, y1: framed.y + framed.height };
	// Drawn in this order: arrows under milk under the sprites, as the sprites are listed.
	const parts: Part[] = [...layout.arrows.map((arrow) => ({ arrow })), { milk: true as const }, ...sprites.allSprites().map((sprite) => ({ sprite }))];
	const grid = makeGrid(parts, (p) => ('arrow' in p ? layout.arrowBox.get(p.arrow)! : 'milk' in p ? layout.pillShadowBox(layout.root) : p.sprite.box), bounds);

	const kept = new Map<string, Tile>();
	const keyOf = (level: number, ix: number, iy: number) => `${level}:${ix}:${iy}`;
	const span = (level: number) => TILE / (level * viewport.pixelRatio);
	let frame = 0;
	// When a tile was last drawn.
	let drawnLast = 0;

	const draw = (level: number, ix: number, iy: number, s: number) => {
		const k = level * viewport.pixelRatio;
		const w = span(level);
		const pad = GUTTER / k;
		const x0 = ix * w - pad;
		const y0 = iy * w - pad;
		const area = { x0, y0, x1: x0 + w + 2 * pad, y1: y0 + w + 2 * pad };
		const { canvas, g } = sprites.offscreenCanvas(TILE + 2 * GUTTER, TILE + 2 * GUTTER, k, x0, y0);
		let whole = true;
		// Decided at the zoom nearest this one that this doubling is stamped at.
		const seenAt = Math.min(level * Math.SQRT2 * 0.999, Math.max(level / Math.SQRT2, s));
		const { from, to } = decidedAt(seenAt, () =>
			highlight.drawPlain(() => {
				arrows.setArrowStroke(g, level);
				for (const p of grid.over(area)) {
					if ('arrow' in p) arrows.fillArrow(g, p.arrow, colours.line);
					else if ('milk' in p) pillPainter.drawMilk(g, layout.root, level);
					else if (p.sprite.draw(g, level) === false) whole = false;
				}
			}),
		);
		const was = kept.get(keyOf(level, ix, iy));
		was?.bitmap.close();
		drawnLast = performance.now();
		kept.set(keyOf(level, ix, iy), { level, ix, iy, bitmap: canvas.transferToImageBitmap(), from, to, whole, drawnAt: drawnLast, used: frame });
		// Those used longest ago let go, never one in sight.
		if (kept.size > MOST_TILES)
			for (const t of [...kept.values()].sort((a, b) => a.used - b.used).slice(0, kept.size - MOST_TILES))
				if (t.used < frame) {
					t.bitmap.close();
					kept.delete(keyOf(t.level, t.ix, t.iy));
				}
	};

	// A tile's stretch of the picture, stamped from `t`, a tile at this level or another, or from the overview.
	const stampFrom = (g: Pen, from: ImageBitmap, sx: number, sy: number, sw: number, x0: number, y0: number, w: number) => g.drawImage(from, sx, sy, sw, sw, x0, y0, w, w);
	const standIn = (g: Pen, level: number, ix: number, iy: number) => {
		const w = span(level);
		const x0 = ix * w;
		const y0 = iy * w;
		// A coarser one, as near as there is: its share of this tile, scaled up.
		for (let j = 1; j <= COARSER; j++) {
			const up = 2 ** j;
			const c = kept.get(keyOf(level / up, Math.floor(ix / up), Math.floor(iy / up)));
			if (!c) continue;
			const k = c.level * viewport.pixelRatio;
			c.used = frame;
			stampFrom(g, c.bitmap, GUTTER + (x0 - Math.floor(ix / up) * span(c.level)) * k, GUTTER + (y0 - Math.floor(iy / up) * span(c.level)) * k, w * k, x0, y0, w);
			return;
		}
		// Else the overview, under as many of the four finer ones as there are.
		const o = overview();
		if (o) stampFrom(g, o.image, (x0 - framed.x) * o.scale, (y0 - framed.y) * o.scale, w * o.scale, x0, y0, w);
		for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
			const f = kept.get(keyOf(level * 2, 2 * ix + dx, 2 * iy + dy));
			if (!f) continue;
			f.used = frame;
			stampFrom(g, f.bitmap, GUTTER, GUTTER, TILE, x0 + (dx * w) / 2, y0 + (dy * w) / 2, w / 2);
		}
	};

	// Fingers on the picture now; and when it last moved or was touched.
	let fingers = 0;
	let busyAt = 0;
	const picture = viewport.canvas;
	picture.addEventListener('pointerdown', (e) => e.pointerType === 'touch' && fingers++, { signal: G.signal });
	for (const up of ['pointerup', 'pointercancel'] as const) picture.addEventListener(up, (e) => e.pointerType === 'touch' && (fingers = Math.max(0, fingers - 1)), { signal: G.signal });
	const busy = () => {
		const now = G.frames.moving || fingers > 0;
		if (now) busyAt = performance.now();
		return now;
	};

	// Wanted next, best first; drawn one at a time when there is nothing else to do.
	let wanted: Wanted[] = [];
	let waiting = 0;
	let idle = 0;
	G.signal.addEventListener('abort', () => {
		clearTimeout(waiting);
		cancelIdleCallback(idle);
	});
	const drawSome = (deadline: IdleDeadline) => {
		idle = 0;
		const stillFor = performance.now() - busyAt;
		if (busy() || stillFor < STILL_FOR) return later(STILL_FOR - (busy() ? 0 : stillFor));
		const s = viewport.screenScale();
		// One, and more only while there is time to and nothing waits to be shown: a tile can take longer than an idle stretch has.
		for (let n = 0; wanted.length && (n === 0 || (!APART && deadline.timeRemaining() > 20)); n++) {
			const { level, ix, iy } = wanted.shift()!;
			draw(level, ix, iy, s);
		}
		G.frames.requestPaint();
	};
	// The next tile, after so long, once the page has a moment.
	const later = (ms: number) => {
		if (waiting || idle) return;
		waiting = window.setTimeout(() => {
			waiting = 0;
			idle = requestIdleCallback(drawSome, { timeout: 500 });
		}, ms);
	};

	const paint = (g: Pen, s: number, view: Box) => {
		frame++;
		const level = sprites.zoomLevelOf(s);
		const want: Wanted[] = [];
		const now = performance.now();
		// Wanted if missing, or seen at a zoom it does not hold for, or missing a picture a while after it was drawn.
		const needs = (level: number, ix: number, iy: number) => {
			const t = kept.get(keyOf(level, ix, iy));
			return !t || s < t.from || s >= t.to || (!t.whole && now - t.drawnAt > RETRY);
		};
		const middle = { x: (view.x0 + view.x1) / 2, y: (view.y0 + view.y1) / 2 };
		const rangeOf = (level: number, b: Box, more = 0) => {
			const w = span(level);
			return { ix0: Math.floor(b.x0 / w) - more, ix1: Math.floor(b.x1 / w) + more, iy0: Math.floor(b.y0 / w) - more, iy1: Math.floor(b.y1 / w) + more, w };
		};
		const { ix0, ix1, iy0, iy1, w } = rangeOf(level, view);
		for (let iy = iy0; iy <= iy1; iy++)
			for (let ix = ix0; ix <= ix1; ix++) {
				if (!inPicture(level, ix, iy)) continue;
				const t = kept.get(keyOf(level, ix, iy));
				if (t) {
					t.used = frame;
					stampFrom(g, t.bitmap, GUTTER, GUTTER, TILE, ix * w, iy * w, w);
				} else standIn(g, level, ix, iy);
				const rank = Math.hypot((ix + 0.5) * w - middle.x, (iy + 0.5) * w - middle.y) / w;
				if (needs(level, ix, iy)) want.push({ level, ix, iy, rank });
			}
		// Then those round it, but on a touch screen not, for room; and the coarser ones under it, for zooming out.
		const ring = rangeOf(level, view, touch.matches ? 0 : 1);
		for (let iy = ring.iy0; iy <= ring.iy1; iy++)
			for (let ix = ring.ix0; ix <= ring.ix1; ix++)
				if ((ix < ix0 || ix > ix1 || iy < iy0 || iy > iy1) && inPicture(level, ix, iy) && needs(level, ix, iy)) want.push({ level, ix, iy, rank: 100 + Math.hypot(ix - (ix0 + ix1) / 2, iy - (iy0 + iy1) / 2) });
		const under = rangeOf(level / 2, view);
		for (let iy = under.iy0; iy <= under.iy1; iy++) for (let ix = under.ix0; ix <= under.ix1; ix++) if (inPicture(level / 2, ix, iy) && needs(level / 2, ix, iy)) want.push({ level: level / 2, ix, iy, rank: 200 });
		wanted = want.sort((a, b) => a.rank - b.rank);
		// The first once it has been still a while; each after that a little after the one before.
		if (wanted.length) later(busy() ? STILL_FOR : drawnLast > busyAt ? APART : STILL_FOR);
	};
	// Whether any of the picture lies in the tile, so empty ones round it are not drawn.
	const inPicture = (level: number, ix: number, iy: number) => {
		const w = span(level);
		return ix * w <= bounds.x1 && (ix + 1) * w >= bounds.x0 && iy * w <= bounds.y1 && (iy + 1) * w >= bounds.y0;
	};
	const forget = () => {
		for (const t of kept.values()) t.bitmap.close();
		kept.clear();
	};
	return { paint, forget };
};
