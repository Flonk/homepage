import type { Pen } from './canvas';

/*
 * Soft shadows, and what is drawn with them, drawn once and stamped: a
 * blurred shadow is the costliest thing a phone's graphics card is asked
 * to draw, and a tile of the picture has hundreds (see draw/tiles.ts).
 * Each is drawn in the screen's pixels at the zoom it is wanted at, kept
 * in memory, not on the card, and stamped where wanted; tiles are drawn at
 * only a few zooms, so few are kept. A shadow is cast by its shape drawn
 * far off, so only the shadow lands, and the shape is drawn over it after.
 */

// Kept so many at most; past that, all let go and drawn again as wanted.
const MOST = 2000;
// So far off a shape is drawn to cast only its shadow, in pixels.
const FAR = 1e5;
const kept = new Map<string, { image: ImageBitmap; x0: number; y0: number; w: number; h: number }>();
const keep = (key: string, value: { image: ImageBitmap; x0: number; y0: number; w: number; h: number }) => {
	if (kept.size >= MOST) {
		for (const k of kept.values()) k.image.close();
		kept.clear();
	}
	kept.set(key, value);
	return value;
};
// A canvas in memory, w × h pixels, its origin at (x0, y0) of the drawing at px pixels to a unit.
const canvasFor = (w: number, h: number, px: number, x0: number, y0: number) => {
	const canvas = new OffscreenCanvas(Math.max(1, Math.ceil(w * px)), Math.max(1, Math.ceil(h * px)));
	const b = canvas.getContext('2d', { willReadFrequently: true })!;
	b.setTransform(px, 0, 0, px, -x0 * px, -y0 * px);
	return { canvas, b };
};
// How far a shadow blurred so many pixels reaches past its shape, in pixels, with one to spare.
const reach = (blur: number, offset: number) => Math.ceil(1.5 * blur + Math.abs(offset)) + 1;
const rounded = (v: number) => Math.round(v * 100) / 100;

/* What `draw` draws about (x, y), within (x0, y0)–(x1, y1) of it, at px
   pixels to a unit, stamped there; drawn once for each `key` and px. */
export const stamped = (g: Pen, key: string, px: number, x: number, y: number, box: { x0: number; y0: number; x1: number; y1: number }, draw: (b: OffscreenCanvasRenderingContext2D) => void) => {
	const k = `${key}@${rounded(px)}`;
	let it = kept.get(k);
	if (!it) {
		const w = box.x1 - box.x0;
		const h = box.y1 - box.y0;
		const { canvas, b } = canvasFor(w, h, px, box.x0, box.y0);
		draw(b);
		it = keep(k, { image: canvas.transferToImageBitmap(), x0: box.x0, y0: box.y0, w, h });
	}
	g.drawImage(it.image, x + it.x0, y + it.y0, it.w, it.h);
};

/* The shadow of `shape`, a path about (0, 0) within `box` of it, at
   (x, y): blurred `blur` and dropped `offset`, both in pixels, in
   `colour`; for each `key`, px, blur and offset drawn once. */
export const shadow = (g: Pen, key: string, px: number, x: number, y: number, box: { x0: number; y0: number; x1: number; y1: number }, shape: Path2D, blur: number, offset: number, colour: string) => {
	const m = reach(blur, offset) / px;
	const around = { x0: box.x0 - m, y0: box.y0 - m, x1: box.x1 + m, y1: box.y1 + m };
	stamped(g, `${key}|${rounded(blur)}|${rounded(offset)}|${colour}`, px, x, y, around, (b) => {
		b.shadowColor = colour;
		b.shadowBlur = blur;
		b.shadowOffsetX = FAR;
		b.shadowOffsetY = offset;
		b.translate(-FAR / px, 0);
		b.fill(shape);
	});
};

/* The shadow of a box with rounded corners, `w` wide and `h` high from
   (x, y): its ends drawn once for each height, corners, blur and zoom,
   and the stretch between them a column of it drawn as wide as wanted, so
   one drawing does for every width. Too narrow for that, blurred as it
   is. Corners as roundRect takes them: one radius, or [top left, top
   right, bottom right, bottom left]. */
export const boxShadow = (g: Pen, x: number, y: number, w: number, h: number, r: number | number[], px: number, blur: number, offset: number, colour: string) => {
	const [tl, tr, br, bl] = typeof r === 'number' ? [r, r, r, r] : r.length === 4 ? r : [r[0], r[0], r[0], r[0]];
	const m = reach(blur, offset) / px;
	// Each end as far in as its corners and the blur round them reach; and a column of flat side between.
	const left = Math.max(tl, bl) + m;
	const right = Math.max(tr, br) + m;
	const column = 2 / px;
	if (w < left + right + column) {
		g.save();
		g.shadowColor = colour;
		g.shadowBlur = blur;
		g.shadowOffsetX = FAR;
		g.shadowOffsetY = offset;
		g.translate(-FAR / (g.getTransform().a || 1), 0);
		g.beginPath();
		g.roundRect(x, y, w, h, r);
		g.fill();
		g.restore();
		return;
	}
	// Drawn as narrow as will do: its ends, and the column between them.
	const narrow = left + right + column;
	const key = `box|${rounded(h * px)}|${[tl, tr, br, bl].map((c) => rounded(c * px)).join(',')}|${rounded(blur)}|${rounded(offset)}|${colour}@${rounded(px)}`;
	let it = kept.get(key);
	if (!it) {
		const box = { x0: -m, y0: -m, x1: narrow - 2 * m + m, y1: h + m };
		const { canvas, b } = canvasFor(box.x1 - box.x0, box.y1 - box.y0, px, box.x0, box.y0);
		b.shadowColor = colour;
		b.shadowBlur = blur;
		b.shadowOffsetX = FAR;
		b.shadowOffsetY = offset;
		b.translate(-FAR / px, 0);
		b.beginPath();
		b.roundRect(0, 0, narrow - 2 * m, h, [tl, tr, br, bl]);
		b.fill();
		it = keep(key, { image: canvas.transferToImageBitmap(), x0: box.x0, y0: box.y0, w: box.x1 - box.x0, h: box.y1 - box.y0 });
	}
	// In the kept image's pixels: its left end, the column, its right end.
	const ipx = it.image.width / it.w;
	const L = left * ipx;
	const R = right * ipx;
	const C = it.image.width - L - R;
	const H = it.image.height;
	const x0 = x - m;
	const y0 = y - m;
	const total = w + 2 * m;
	g.drawImage(it.image, 0, 0, L, H, x0, y0, left, it.h);
	g.drawImage(it.image, L, 0, C, H, x0 + left, y0, total - left - right, it.h);
	g.drawImage(it.image, L + C, 0, R, H, x0 + total - right, y0, right, it.h);
};
