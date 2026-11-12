import type { Box } from '../layout';
import { BUBBLE, SHOWN } from '../settings';
import { type Pen, shownAt } from '../render/canvas';
import { type Node, corner, SERIF, SANS, MONO } from '../client/base';
import { MARK as ANIMAL_EMOJI, MILK } from '../render/Beasts';
import type { Bubble, BubbleKind, Drawing, MarkPainter, Remark, Spot } from './types';
import { BUBBLE_H, BUBBLE_TAIL, BUBBLE_W } from './bubbles';
import { FLAG_W, toolbarOf, type SectionKind } from '../toolbar';
import { shadow, stamped } from '../render/shadows';
import { nameOf } from '../render/Regions';

// The protected names' seals, coloured as the EU's are.
const SEAL_COLOUR: Record<string, string> = { PDO: '#b8102a', PGI: '#1d4f9c' };
const SEAL_GOLD = '#f2c200';
/* A bubble hovered rises: this much bigger, this far up in its corner
   mark's radius, and from Material's elevation 2 to 8 in its shadows
   (umbra, penumbra, ambient: y, blur and opacity, in dp; their spread,
   which a canvas has not, left out). A dp this much of that radius. */
const BUBBLE_RAISED = 1.1;
const BUBBLE_LIFT = 0.3;
const BUBBLE_DP = 0.12;
const ELEVATION_2 = [[3, 1, 0.2], [2, 2, 0.14], [1, 5, 0.12]];
const ELEVATION_8 = [[5, 5, 0.2], [8, 10, 0.14], [3, 14, 0.12]];
// So far off, in device pixels, a shadow is cast from: its shape out of sight, only its shadow put down.
const FAR = 1e5;
// The site's fake luminosity border on black (--flb in global.css), and its like on white.
const FLB = 'rgb(255 255 255 / 0.2)';
const FLB_ON_WHITE = 'rgb(0 0 0 / 0.18)';
// Letters on a bubble, in the middle of it, in the radius of its corner mark.
const letters = (b: OffscreenCanvasRenderingContext2D, text: string, font: string, colour: string | null, x: number, y: number, r: number) => {
	b.font = font;
	b.textAlign = 'center';
	b.textBaseline = 'middle';
	// Cut through the box, where no colour is given.
	if (colour) b.fillStyle = colour;
	else b.globalCompositeOperation = 'destination-out';
	b.fillText(text, x, y + r * 0.06);
	b.globalCompositeOperation = 'source-over';
};
// A logo, from its file, as big as fits `side` across, in the middle.
const logo = (b: OffscreenCanvasRenderingContext2D, image: CanvasImageSource & { width: number; height: number }, x: number, y: number, side: number) => {
	const k = side / Math.max(image.width, image.height);
	b.drawImage(image, x - (image.width * k) / 2, y - (image.height * k) / 2, image.width * k, image.height * k);
};
// The logos the bubbles that have one show: Wikipedia's globe, Claude's spark.
const LOGOS: Partial<Record<BubbleKind, string>> = { wikipedia: '/assets/milk/marks/wikipedia.webp', claude: '/assets/milk/marks/claude.webp' };
/* Each kind of bubble, its box's colour, its edge's and its mark: T3's
   the site's mark, black with T3 cut out of it (see T3Mark); Wikipedia's
   and Claude's white, with their logos as they are. */
type Mark = (b: OffscreenCanvasRenderingContext2D, x: number, y: number, r: number, image: (CanvasImageSource & { width: number; height: number }) | null) => void;
const LOOKS: Record<BubbleKind, { fill: string; edge: string; mark: Mark }> = {
	t3: { fill: '#000', edge: FLB, mark: (b, x, y, r) => letters(b, 'T3', `700 ${r * 1.05}px ${MONO()}`, null, x, y, r) },
	wikipedia: { fill: '#fff', edge: FLB_ON_WHITE, mark: (b, x, y, r, image) => image && logo(b, image, x, y, r * 1.75) },
	claude: { fill: '#fff', edge: FLB_ON_WHITE, mark: (b, x, y, r, image) => image && logo(b, image, x, y, r * 1.55) },
};

// The marks on a pill's corners: its flags, its animals, its remarks, its seal.
export const makeMarkPainter = (G: Drawing): MarkPainter => {
	const { layout } = G;
	const colours = G.appearance.colours;
	const shadowPx = (s: number) => s * G.viewport.pixelRatio;

	const markRowBox = (spots: Spot[], below: number): Box => {
		const { r, y } = spots[0];
		return { x0: spots[0].x - r * 1.5, x1: spots.at(-1)!.x + r * 1.5, y0: y - r * 1.5, y1: y + r * below };
	};
	// A round mark, with the pills' soft shadow, stamped (see shadows.ts); and its edge, as a pill's is.
	const drawDisc = (g: Pen, x: number, y: number, r: number, fill: string, s: number) => {
		const px = shadowPx(s);
		const circle = new Path2D();
		circle.arc(0, 0, r, 0, Math.PI * 2);
		shadow(g, `disc|${r}`, px, x, y, { x0: -r, y0: -r, x1: r, y1: r }, circle, r * 0.2 * px, r * 0.08 * px, 'rgb(0 0 0 / 0.18)');
		g.beginPath();
		g.arc(x, y, r, 0, Math.PI * 2);
		g.fillStyle = fill;
		g.fill();
	};
	const drawDiscRim = (g: Pen, n: Node, x: number, y: number, r: number) => {
		g.beginPath();
		g.arc(x, y, r, 0, Math.PI * 2);
		g.lineWidth = 1.2 * layout.pillRimWidth(n);
		g.strokeStyle = colours.rim;
		g.stroke();
	};

	/* Along its bottom right corner, left to right: its remarks, and its
	   seal, always rightmost. Each its spot in that row. */
	const bottomRow = (n: Node) => {
		const remarks = n.unsure ? 1 : 0;
		const row = corner(n, remarks + (n.protected ? 1 : 0), true, true);
		return { remarks: row.slice(0, remarks), seal: row[remarks] };
	};
	/* A name on one line, or where it is wider than `room`, on two, broken
	   between the words where that makes the longer line shortest. */
	const linesOf = (g: Pen, name: string, room: number) => {
		const words = name.split(' ');
		if (words.length < 2 || g.measureText(name).width <= room) return [name];
		let best = [name];
		let shortest = Infinity;
		for (let i = 1; i < words.length; i++) {
			const two = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
			const longer = Math.max(...two.map((l) => g.measureText(l).width));
			if (longer < shortest) {
				shortest = longer;
				best = two;
			}
		}
		return best;
	};
	// A regional product's flags, in its toolbar's "local to" section (see toolbar.ts).
	const flagSpots = (n: Node) => (toolbarOf(n).section('local')?.items ?? []).map(({ box, i }) => ({ ...box, country: n.regions![i] }));
	// Its toolbar, shown once its items would be as big as a bubble shows at, all of it at once.
	const toolbarShown = (n: Node, s: number) => shownAt(toolbarOf(n).r * BUBBLE_H, s, SHOWN.bubble);
	// An item's caption: a flag's country's name, an animal's milk's.
	const captionOf = (n: Node, kind: SectionKind, i: number) => (kind === 'local' ? nameOf(n.regions![i]) : kind === 'made' ? MILK[n.beasts![i]] : '').toUpperCase();
	/* Its toolbar's words, once big enough to read: each section's header in
	   small capitals in the middle over it; and under each item of a section
	   with captions, its caption in capitals, the smallest, on two lines
	   where it is wider than its item, and smaller still only if a line
	   still is, so no two run together. */
	const drawToolbar = (g: Pen, n: Node, s: number) => {
		if (!toolbarShown(n, s)) return true;
		const { r, y0, sections } = toolbarOf(n);
		g.fillStyle = colours.dim;
		g.textAlign = 'center';
		const size = r * BUBBLE.headerFont;
		if (shownAt(size, s)) {
			g.font = `600 ${size}px ${SANS()}`;
			g.textBaseline = 'alphabetic';
			for (const { header, x0, x1 } of sections) g.fillText(header, (x0 + x1) / 2, y0 - r * 0.3);
		}
		g.textBaseline = 'top';
		for (const { kind, items, captioned } of sections) {
			if (!captioned) continue;
			for (const { box, i } of items) {
				const room = box.x1 - box.x0 + r * BUBBLE.between * 0.8;
				let small = r * BUBBLE.captionFont;
				g.font = `500 ${small}px ${SANS()}`;
				const lines = linesOf(g, captionOf(n, kind, i), room);
				const wide = Math.max(...lines.map((l) => g.measureText(l).width));
				if (wide > room) small *= room / wide;
				if (!shownAt(small, s)) continue;
				g.font = `500 ${small}px ${SANS()}`;
				lines.forEach((line, k) => g.fillText(line, (box.x0 + box.x1) / 2, box.y1 + r * 0.12 + k * small * 1.05));
			}
		}
		return true;
	};
	/* Each the shape of a bubble with no tail, its flag filling it, edged as
	   a bubble is but flat, with no shadow, and shown with its toolbar; its
	   country's name under it with the toolbar's words (see drawToolbar). */
	const drawFlags = (g: Pen, n: Node, s: number) => {
		const { r } = toolbarOf(n);
		if (!toolbarShown(n, s)) return true;
		let whole = true;
		const t = g.getTransform();
		const spots = flagSpots(n);
		for (const { country, x0, x1, y0, y1 } of spots) {
			const k = Math.min(Math.hypot(t.a, t.b), 512 / (x1 - x0));
			const look = flagLookOf(country, Math.round(r * k * 4) / 4, Math.round((2 * k * 10) / s) / 10);
			if (look) g.drawImage(look, x0, y0, x1 - x0, y1 - y0);
			else whole = false;
		}
		return whole;
	};

	/* The animals whose milk it is, in its toolbar's "made from" section
	   (see toolbar.ts): bare emoji filling their squares, flat, shown with
	   its toolbar. */
	const animalSpots = (n: Node) => (toolbarOf(n).section('made')?.items ?? []).map(({ box, i }) => ({ ...box, emoji: ANIMAL_EMOJI[n.beasts![i]] }));
	const drawAnimals = (g: Pen, n: Node, s: number) => {
		if (!toolbarShown(n, s)) return true;
		const px = shadowPx(s);
		for (const { emoji, x0, x1, y0, y1 } of animalSpots(n)) {
			// Its emoji as big as its square, its middle; as it was drawn about a corner mark's middle, in that mark's radius.
			const r = (y1 - y0) / 2;
			const x = (x0 + x1) / 2;
			const y = (y0 + y1) / 2;
			// Drawn once for its size and stamped (see shadows.ts): an emoji is slow to draw.
			stamped(g, `beast|${emoji}|${r}`, px, x, y, { x0: -1.3 * r, y0: -1.3 * r, x1: 1.3 * r, y1: 1.3 * r }, (b) => {
				b.font = `${r * 2}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
				b.textAlign = 'center';
				b.textBaseline = 'middle';
				b.fillStyle = '#000';
				b.fillText(emoji, 0, 0);
			});
		}
		return true;
	};

	// Its remarks, on the bottom right corner, between its flags and its seal: a guess about it.
	const remarksOf = (n: Node): Remark[] => {
		const said = n.unsure ? [{ kind: 'unsure' as const, text: n.unsure }] : [];
		return bottomRow(n).remarks.map((at, i) => ({ ...said[i], ...at, node: n }));
	};
	// A guess amber, with a ?. Edged as a flag is.
	const drawRemarks = (g: Pen, n: Node, s: number) => {
		for (const { r, x, y } of remarksOf(n)) {
			drawDisc(g, x, y, r, colours.unsure, s);
			drawDiscRim(g, n, x, y, r);
			if (!shownAt(r * 1.4, s)) continue;
			g.textAlign = 'center';
			g.textBaseline = 'middle';
			g.fillStyle = '#fff';
			g.font = `600 ${r * 1.3}px ${SERIF()}`;
			g.fillText('?', x, y + r * 0.08);
		}
		return true;
	};

	/* A protected name's seal on the bottom right corner, a rosette: red
	   ringed in gold for a PDO, blue for a PGI, with a gold star, and two
	   ribbon tails hanging behind it, notched at their ends. Its tails and
	   its rosette drawn apart, the flags between them (see sprites.ts). */
	const sealSpot = (n: Node) => bottomRow(n).seal;
	// How far below the seal's middle its tails reach, in its radius.
	const TAIL = 2.1;
	const sealColour = (n: Node) => SEAL_COLOUR[n.protected!] ?? '#c08a00';
	const drawSealTails = (g: Pen, n: Node, s: number) => {
		const { r, x, y } = sealSpot(n);
		const colour = sealColour(n);
		for (const side of [-1, 1]) {
			// Each tail a strip leaning out, from behind the middle down to a V cut into its end, about the seal's middle.
			const top = side * r * 0.15;
			const foot = side * r * 0.75;
			const w = r * 0.32;
			const strip = new Path2D();
			strip.moveTo(top - w, 0);
			strip.lineTo(top + w, 0);
			strip.lineTo(foot + w, r * TAIL);
			strip.lineTo(foot, r * (TAIL - 0.35));
			strip.lineTo(foot - w, r * TAIL);
			strip.closePath();
			// Its shadow stamped (see shadows.ts), then the strip over it.
			const px = shadowPx(s);
			shadow(g, `tail|${side}|${r}`, px, x, y, { x0: -r * 1.2, y0: 0, x1: r * 1.2, y1: r * TAIL }, strip, r * 0.2 * px, r * 0.08 * px, 'rgb(0 0 0 / 0.18)');
			g.save();
			g.translate(x, y);
			g.fillStyle = colour;
			g.fill(strip);
			g.restore();
			// A darker fold down its inner edge, so it reads as ribbon.
			g.fillStyle = 'rgb(0 0 0 / 0.18)';
			g.beginPath();
			g.moveTo(x + top - side * w, y);
			g.lineTo(x + top - side * w * 0.2, y);
			g.lineTo(x + foot - side * w * 0.2, y + r * (TAIL - 0.3));
			g.lineTo(x + foot - side * w, y + r * TAIL);
			g.closePath();
			g.fill();
		}
		return true;
	};
	const drawSeal = (g: Pen, n: Node, s: number) => {
		const { r, x, y } = sealSpot(n);
		drawDisc(g, x, y, r, sealColour(n), s);
		g.beginPath();
		g.arc(x, y, r * 0.78, 0, Math.PI * 2);
		g.lineWidth = r * 0.16;
		g.strokeStyle = SEAL_GOLD;
		g.stroke();
		drawDiscRim(g, n, x, y, r);
		if (shownAt(r, s)) {
			g.font = `${r * 1.05}px ${SANS()}`;
			g.textAlign = 'center';
			g.textBaseline = 'middle';
			g.fillStyle = SEAL_GOLD;
			g.fillText('★', x, y + r * 0.05);
		}
		return true;
	};

	/* A bubble's look, in the screen's pixels: a rounded box with its tail
	   let into its bottom edge, slanting left, so the edge runs round both;
	   the mark of what it opens on it, cut through where it has no colour;
	   edged inside, `edge` wide. Drawn once for each kind, size and edge,
	   and kept: bubbles alike are many, and every canvas drawn is the
	   graphics card's to draw and keep, which a phone's has no room for.
	   Kept in memory, not on the card: a sprite's canvas is small enough to
	   be drawn in memory, and a look kept on the card would have to be read
	   back off it, waiting on all it has to do, at every stamp. */
	const looks = new Map<string, ImageBitmap>();
	const MOST_LOOKS = 300;
	const lookOf = (kind: BubbleKind, r: number, edge: number, marked: boolean) => {
		const key = `${kind}|${r}|${edge}|${marked}`;
		let kept = looks.get(key);
		if (kept) return kept;
		const look = LOOKS[kind];
		// Its logo, if it has one: not in yet, nothing drawn, and drawn again once it is.
		const image = marked && LOGOS[kind] ? G.appearance.imageOf(LOGOS[kind]!) : null;
		if (marked && LOGOS[kind] && !image) return null;
		const w = r * BUBBLE_W;
		const h = r * BUBBLE_H;
		const tail = r * BUBBLE_TAIL;
		const mid = w / 2;
		const box = new OffscreenCanvas(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h + tail)));
		const b = box.getContext('2d', { willReadFrequently: true })!;
		const round = r * 0.45;
		const outline = new Path2D();
		outline.moveTo(round, 0);
		outline.arcTo(w, 0, w, h, round);
		outline.arcTo(w, h, 0, h, round);
		outline.lineTo(mid + r * 0.1, h);
		outline.lineTo(mid - r * 1.05, h + tail);
		outline.lineTo(mid - r * 0.95, h);
		outline.arcTo(0, h, 0, 0, round);
		outline.arcTo(0, 0, w, 0, round);
		outline.closePath();
		b.fillStyle = look.fill;
		b.fill(outline);
		if (marked) look.mark(b, mid, h / 2, r, image);
		// Drawn twice as wide, clipped to the inside.
		b.save();
		b.clip(outline);
		b.lineWidth = edge;
		b.strokeStyle = look.edge;
		b.stroke(outline);
		b.restore();
		kept = box.transferToImageBitmap();
		if (looks.size >= MOST_LOOKS) {
			for (const old of looks.values()) old.close();
			looks.clear();
		}
		looks.set(key, kept);
		return kept;
	};
	/* A flag's look: a bubble's box without its tail, `r` its radius in
	   pixels, the flag filling it, edged inside `edge` wide; kept as a
	   bubble's is. Its flag not in yet, nothing drawn, and drawn again once
	   it is. */
	const flagLookOf = (country: string, r: number, edge: number) => {
		const key = `flag|${country}|${r}|${edge}`;
		let kept = looks.get(key);
		if (kept) return kept;
		const image = G.appearance.imageOf(`/assets/flags/${country.toLowerCase()}.webp`);
		if (!image) return null;
		const w = r * FLAG_W;
		const h = r * BUBBLE_H;
		const box = new OffscreenCanvas(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)));
		const b = box.getContext('2d', { willReadFrequently: true })!;
		const outline = new Path2D();
		outline.roundRect(0, 0, w, h, r * 0.45);
		b.save();
		b.clip(outline);
		b.drawImage(image, 0, 0, w, h);
		b.lineWidth = edge;
		b.strokeStyle = FLB_ON_WHITE;
		b.stroke(outline);
		b.restore();
		kept = box.transferToImageBitmap();
		if (looks.size >= MOST_LOOKS) {
			for (const old of looks.values()) old.close();
			looks.clear();
		}
		looks.set(key, kept);
		return kept;
	};
	/* The same look on the ground, its shadows cast already, room round it
	   for them, `margin` pixels: stamped once, not three shadows blurred
	   again for every bubble, which a phone's graphics card is slow at. A
	   dp this much of its radius, as on a raised one (see drawBubble). */
	const grounded = new Map<string, { bitmap: ImageBitmap; margin: number }>();
	const groundedOf = (key: string, look: ImageBitmap, r: number) => {
		let kept = grounded.get(key);
		if (kept) return kept;
		const dp = r * BUBBLE_DP;
		const margin = Math.ceil(7 * dp) + 1;
		const box = new OffscreenCanvas(look.width + 2 * margin, look.height + 2 * margin);
		const b = box.getContext('2d', { willReadFrequently: true })!;
		for (const [y, blur, alpha] of ELEVATION_2) {
			b.shadowColor = `rgb(0 0 0 / ${alpha})`;
			b.shadowBlur = blur * dp;
			b.shadowOffsetX = FAR;
			b.shadowOffsetY = y * dp;
			b.drawImage(look, margin - FAR, margin);
		}
		b.shadowColor = 'transparent';
		b.drawImage(look, margin, margin);
		kept = { bitmap: box.transferToImageBitmap(), margin };
		if (grounded.size >= MOST_LOOKS) {
			for (const old of grounded.values()) old.bitmap.close();
			grounded.clear();
		}
		grounded.set(key, kept);
		return kept;
	};

	/* A speech bubble over a pill or a step (see bubbles.ts), the mark of
	   what it opens on it, with a drop shadow. Hovered, it rises, eased (see
	   rise in pointer.ts). Stamped from its look (above), and set down with
	   its shadow. Pressed, it opens what it says (see overlay.ts). */
	const drawBubble = (g: Pen, bubble: Bubble, s: number) => {
		const { r, kind } = bubble;
		// Shown once big enough to see and press, as all else is (see shownAt); its mark is then too.
		if (!shownAt(r * BUBBLE_H, s, SHOWN.bubble)) return true;
		const { x0, x1, y0, y1 } = bubble.box;
		const tail = r * BUBBLE_TAIL;
		const mid = (x0 + x1) / 2;
		const middle = (y0 + y1) / 2;
		const v = G.pointer?.raised.get(bubble) ?? 0;
		const up = v * v * (3 - 2 * v);
		const grown = 1 + (BUBBLE_RAISED - 1) * up;
		g.save();
		g.translate(mid, middle - r * BUBBLE_LIFT * up);
		g.scale(grown, grown);
		g.translate(-mid, -middle);
		/* In device pixels, as the pen draws, never bigger than a sprite, to a
		   quarter pixel; its edge a CSS pixel wide, to a tenth: looks this
		   near alike are one look. */
		const t = g.getTransform();
		const k = Math.min(Math.hypot(t.a, t.b), 512 / (x1 - x0));
		const size = Math.round(r * k * 4) / 4;
		const edge = Math.round((2 * k * 10) / s) / 10;
		// On the ground, stamped with its shadows as kept.
		if (!up) {
			const marked = shownAt(r, s);
			const look = lookOf(kind, size, edge, marked);
			if (!look) {
				g.restore();
				return false;
			}
			const { bitmap, margin } = groundedOf(`${kind}|${size}|${edge}|${marked}`, look, size);
			const m = (margin * (x1 - x0)) / (bitmap.width - 2 * margin);
			g.drawImage(bitmap, x0 - m, y0 - m, x1 - x0 + 2 * m, y1 - y0 + tail + 2 * m);
			g.restore();
			return true;
		}
		const box = lookOf(kind, size, edge, shownAt(r, s));
		if (!box) {
			g.restore();
			return false;
		}
		// Raised, each shadow cast by its shape drawn far off, growing as it rises, then the shape itself.
		const dp = r * BUBBLE_DP * shadowPx(s);
		const far = FAR / Math.hypot(t.a, t.b);
		ELEVATION_2.forEach(([y, blur, alpha], i) => {
			const [y8, blur8, alpha8] = ELEVATION_8[i];
			g.shadowColor = `rgb(0 0 0 / ${alpha + (alpha8 - alpha) * up})`;
			g.shadowBlur = (blur + (blur8 - blur) * up) * dp;
			g.shadowOffsetX = FAR;
			g.shadowOffsetY = (y + (y8 - y) * up) * dp;
			g.drawImage(box, x0 - far, y0, x1 - x0, y1 - y0 + tail);
		});
		g.shadowColor = 'transparent';
		g.shadowOffsetX = 0;
		g.drawImage(box, x0, y0, x1 - x0, y1 - y0 + tail);
		g.restore();
		return true;
	};

	return {
		flagSpots,
		drawBubble,
		animalSpots,
		remarksOf,
		sealSpot,
		sameRemark: (a, b) => a?.node === b?.node && a?.kind === b?.kind,
		markRowBox,
		drawFlags,
		drawToolbar,
		drawAnimals,
		drawRemarks,
		drawSeal,
		drawSealTails,
		drawDisc,
		drawDiscRim,
	};
};
