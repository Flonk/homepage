import { FONT, MONO, NODE_H, PAD_X, PANEL_PADDING, PICTURE_GAP, RADIUS, ROW_GAP, measure, type Node } from '../client/base';
import type { Box } from '../layout';
import { FAME, FAME_TOP_10, FAME_TOP_50, SHOWN, STANDING } from '../settings';
import { bubbleKindsOf, toolbarHeight, toolbarOf } from '../toolbar';
import { font, pillBody, roundRect, shownAt, type Pen } from '../render/canvas';
import type { Bubble, CheeseList, Drawing } from './types';

type Listed = NonNullable<Node['everyone']>[number];
// A cheese laid in its list: drawn as a pill is, so its toolbar is too; where it is, from the list's top left, its toolbar above it.
type Laid = { n: Node; x: number; y: number };

// The switch's height and the room round it, in a pill's height at its table's scale; the scroll bar's width, in the same.
const SWITCH_H = 0.55;
const SWITCH_PAD = 0.3;
const BAR_W = 0.12;
/* The least the plain cheeses (none of the world's best known, nor picked
   for the table) are shrunk to, to fit all of a list into its table's
   room; past that it scrolls. */
const LEAST_PLAIN = 0.4;

/* Each cheese type's table switched, by a switch at its top right, to a
   list of all its cheeses in the same room: those on the table and those
   it leaves out, biggest first, as big as they would be on it (the
   world's best known bigger, as on the table, see ownScale in sizes.ts),
   each with its toolbar, its bubbles opening what they say. Packed as a
   skyline is: each, biggest first, as high up as it fits and then as far
   left, so the small fill in beside the big. Scrolled by the wheel or a
   finger where there is more than fits. Drawn over the picture each frame
   (see paintNow in frames.ts), so switching draws no tile again. */
export const makeCheeseList = (G: Drawing): CheeseList => {
	const { layout, viewport, markPainter } = G;
	const colours = G.appearance.colours;
	const families = layout.nodes.filter((n) => n.everyone?.length && layout.panels.has(n));
	const told = new Set([...G.figure.querySelectorAll<HTMLTemplateElement>('template[data-milk-story]')].map((t) => t.dataset.milkStory));
	// Those switched to their list, and how far each is scrolled down.
	const open = new Map<Node, number>();
	// The one found by the search in each, marked as a selected pill is.
	const marked = new Map<Node, string>();

	const scaleOf = (f: Node) => layout.panels.get(f)!.scale;
	const boxOf = (f: Node): Box => {
		const panel = layout.panels.get(f)!;
		const top = f.y + f.h / 2;
		const left = f.x - f.w / 2;
		return { x0: left, y0: top, x1: left + panel.w, y1: top + panel.h };
	};
	const within = (b: Box, x: number, y: number) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1;
	const label = (f: Node) => (open.has(f) ? '▦ TABLE' : `☰ ALL ${f.everyone!.length}`);
	const switchBox = (f: Node): Box => {
		const k = scaleOf(f) * NODE_H;
		const b = boxOf(f);
		const h = SWITCH_H * k;
		const w = measure(label(f), h * 0.45, '600') + h;
		const x1 = b.x1 - SWITCH_PAD * k;
		const y0 = b.y0 + SWITCH_PAD * k;
		return { x0: x1 - w, x1, y0, y1: y0 + h };
	};

	// As big as on the table: by its rank among the world's best known, else its standing there.
	const buff = (c: Listed) => (c.fame ? FAME * (c.fame <= 10 ? FAME_TOP_10 : c.fame <= 50 ? FAME_TOP_50 : 1) : c.standing ? STANDING[c.standing] : 1);
	// A cheese as a pill, sized as a pill is (see layout/pills.ts), placed later.
	const pillOf = (c: Listed, s: number): Node => {
		const h = NODE_H * s;
		const w = measure(c.label, FONT * s, '400', MONO()) + 2 * PAD_X * s + (c.image ? h + PICTURE_GAP * s : 0);
		return { ...c, example: true, niche: 2, story: told.has(c.id) || undefined, x: 0, y: 0, w, h, dist: 0 } as unknown as Node;
	};

	const laidOut = new Map<Node, { items: Laid[]; h: number }>();
	/* As big as on the table where all of it fits; else its plain cheeses
	   shrunk, as little as lets it fit, to no less than LEAST_PLAIN. */
	const layOut = (f: Node) => {
		let laid = laidOut.get(f);
		if (laid) return laid;
		const room = boxOf(f).y1 - boxOf(f).y0;
		laid = packed(f, 1);
		if (laid.h > room) {
			let [lo, hi] = [LEAST_PLAIN, 1];
			laid = packed(f, lo);
			if (laid.h <= room)
				for (let i = 0; i < 8; i++) {
					const mid = (lo + hi) / 2;
					const tried = packed(f, mid);
					if (tried.h <= room) [lo, laid] = [mid, tried];
					else hi = mid;
				}
		}
		laidOut.set(f, laid);
		return laid;
	};
	const packed = (f: Node, plain: number) => {
		const k = scaleOf(f);
		const b = boxOf(f);
		const pad = PANEL_PADDING * k;
		const gap = ROW_GAP * k;
		const width = b.x1 - b.x0 - 2 * pad - BAR_W * NODE_H * k * 2;
		const top = (SWITCH_H + 2 * SWITCH_PAD) * NODE_H * k;
		const sorted = [...f.everyone!].sort((a, b) => buff(b) - buff(a) || a.label.localeCompare(b.label));
		// The skyline: how far down each stretch across is taken, left to right.
		let sky = [{ x: 0, w: width, y: top }];
		const items: Laid[] = [];
		for (const c of sorted) {
			const n = pillOf(c, k * (buff(c) > 1 ? buff(c) : buff(c) * plain));
			// Its toolbar over it, and as far left as the toolbar's sections reach (see toolbarOf), at least its pill.
			const above = toolbarHeight(n);
			const sections = toolbarOf(n).sections;
			const left = Math.max(n.w / 2, ...sections.map((x) => -x.x0));
			const w = Math.min(width, left + n.w / 2 + gap);
			const h = above + n.h + gap;
			// The highest place along the skyline where it fits across, then the leftmost.
			let best = { x: 0, y: Infinity };
			for (const seg of sky) {
				if (seg.x + w > width + 1e-6) break;
				const y = Math.max(...sky.filter((t) => t.x < seg.x + w - 1e-6 && t.x + t.w > seg.x + 1e-6).map((t) => t.y));
				if (y < best.y - 1e-6) best = { x: seg.x, y };
			}
			items.push({ n, x: pad + best.x + left - n.w / 2, y: best.y + above });
			// The skyline raised under it.
			const x0 = best.x;
			const x1 = best.x + w;
			const next: typeof sky = [];
			for (const t of sky) {
				if (t.x + t.w <= x0 || t.x >= x1) next.push(t);
				else {
					if (t.x < x0) next.push({ x: t.x, w: x0 - t.x, y: t.y });
					if (t.x + t.w > x1) next.push({ x: x1, w: t.x + t.w - x1, y: t.y });
				}
			}
			next.push({ x: x0, w, y: best.y + h });
			next.sort((a, b) => a.x - b.x);
			sky = next.reduce<typeof sky>((out, t) => {
				const last = out.at(-1);
				if (last && Math.abs(last.y - t.y) < 1e-6) last.w += t.w;
				else out.push({ ...t });
				return out;
			}, []);
		}
		return { items, h: Math.max(...sky.map((t) => t.y)) + pad };
	};
	// How far it can be scrolled: what is below its room.
	const most = (f: Node) => Math.max(0, layOut(f).h - (boxOf(f).y1 - boxOf(f).y0));

	// Its cheeses where they are now, scrolled; and their bubbles there.
	const place = (f: Node) => {
		const b = boxOf(f);
		const scroll = open.get(f)!;
		for (const { n, x, y } of layOut(f).items) {
			n.x = b.x0 + x + n.w / 2;
			n.y = b.y0 + y - scroll + n.h / 2;
		}
	};
	const bubblesOf = (n: Node): Bubble[] => {
		const toolbar = toolbarOf(n);
		const kinds = bubbleKindsOf(n);
		return (toolbar.section('read')?.items ?? []).map(({ box, i }) => ({ kind: kinds[i], node: n, r: toolbar.r, box }));
	};
	// Those of its cheeses in sight, their toolbars too.
	const inSightOf = (f: Node, view: Box) => {
		const b = boxOf(f);
		const top = Math.max(b.y0, view.y0);
		const bottom = Math.min(b.y1, view.y1);
		return layOut(f).items.map(({ n }) => n).filter((n) => n.y - n.h / 2 - toolbarHeight(n) <= bottom && n.y + n.h / 2 >= top);
	};

	const drawSwitch = (g: Pen, f: Node, s: number) => {
		const b = switchBox(f);
		const h = b.y1 - b.y0;
		if (!shownAt(h * 0.45, s)) return;
		const on = open.has(f);
		roundRect(g, b.x0, b.y0, b.x1 - b.x0, h, h / 2);
		g.fillStyle = on ? colours.text : colours.ground;
		g.fill();
		g.lineWidth = h * 0.06;
		g.strokeStyle = colours.tableEdge;
		g.stroke();
		g.font = font(h * 0.45, '600');
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		g.fillStyle = on ? colours.ground : colours.text;
		g.fillText(label(f), (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2);
	};

	const drawPill = (g: Pen, n: Node, s: number, lit: boolean) => {
		const x0 = n.x - n.w / 2;
		const y0 = n.y - n.h / 2;
		const { w, h } = n;
		const r = RADIUS * (h / NODE_H);
		pillBody(g, x0, y0, w, h, r, colours, s * viewport.pixelRatio);
		let photo = 0;
		if (n.image) {
			photo = h + PICTURE_GAP * (h / NODE_H);
			const im = shownAt(h, s, SHOWN.photo) ? G.appearance.imageOf(n.image.src) : null;
			if (im) {
				const crop = Math.min(im.naturalWidth, im.naturalHeight);
				g.save();
				roundRect(g, x0, y0, h, h, [r, 0, 0, r]);
				g.clip();
				g.drawImage(im, (im.naturalWidth - crop) / 2, (im.naturalHeight - crop) / 2, crop, crop, x0, y0, h, h);
				g.restore();
			}
		}
		const size = FONT * (h / NODE_H);
		if (shownAt(size, s)) {
			g.font = `400 ${size}px ${MONO()}`;
			g.textAlign = 'center';
			g.textBaseline = 'middle';
			g.fillStyle = n.standing === 'pick' || n.standing === 'famous' || n.fame ? colours.text : colours.dim;
			g.fillText(n.label, x0 + photo + (w - photo) / 2, n.y);
		}
		roundRect(g, x0, y0, w, h, r);
		g.lineWidth = Math.min(1, h / NODE_H) * (lit ? 2.5 : 1.2);
		g.strokeStyle = lit ? colours.lit : colours.rim;
		g.stroke();
	};

	// Over the table, on the ground as the panel is: its cheeses in sight, with their toolbars.
	const drawList = (g: Pen, f: Node, s: number, view: Box) => {
		const b = boxOf(f);
		const k = scaleOf(f);
		place(f);
		g.save();
		g.beginPath();
		g.rect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
		g.fillStyle = colours.ground;
		g.fill();
		g.clip();
		for (const n of inSightOf(f, view)) {
			drawPill(g, n, s, marked.get(f) === n.id);
			if (n.regions?.length) markPainter.drawFlags(g, n, s);
			if (n.beasts?.length) markPainter.drawAnimals(g, n, s);
			if (toolbarOf(n).sections.length) markPainter.drawToolbar(g, n, s);
			for (const bubble of bubblesOf(n)) markPainter.drawBubble(g, bubble, s);
		}
		// Where in it the room is: a bar down its right edge, where there is more than fits.
		const all = layOut(f).h;
		const room = b.y1 - b.y0;
		if (all > room) {
			const bw = BAR_W * NODE_H * k;
			roundRect(g, b.x1 - bw * 1.5, b.y0 + (open.get(f)! / all) * room, bw, (room / all) * room, bw / 2);
			g.fillStyle = colours.tableEdge;
			g.fill();
		}
		g.restore();
		// Edged as the panel is, down its sides and along its bottom.
		g.beginPath();
		g.moveTo(b.x0, b.y0);
		g.lineTo(b.x0, b.y1);
		g.lineTo(b.x1, b.y1);
		g.lineTo(b.x1, b.y0);
		g.lineWidth = 1.2 * k;
		g.strokeStyle = colours.tableEdge;
		g.stroke();
	};

	const openAt = (x: number, y: number) => [...open.keys()].find((f) => within(boxOf(f), x, y));
	// Whether it would move, scrolled by so much of the screen: not past its top or its end.
	const scrolls = (x: number, y: number, dy: number) => {
		const f = openAt(x, y);
		if (!f) return null;
		const to = Math.min(most(f), Math.max(0, open.get(f)! + dy / viewport.screenScale()));
		return to !== open.get(f) ? { f, to } : null;
	};
	return {
		paint: (g, s, view) => {
			const inSight = (b: Box) => b.x1 >= view.x0 && b.x0 <= view.x1 && b.y1 >= view.y0 && b.y0 <= view.y1;
			for (const f of families) {
				if (!inSight(boxOf(f))) continue;
				if (open.has(f)) drawList(g, f, s, view);
				drawSwitch(g, f, s);
			}
		},
		// A tap on a switch flips it, the list shown from its top.
		toggleAt: (x, y) => {
			const f = families.find((f) => within(switchBox(f), x, y));
			if (!f) return false;
			if (open.has(f)) open.delete(f);
			else open.set(f, 0);
			marked.delete(f);
			G.frames.requestPaint();
			return true;
		},
		covers: (x, y) => !!openAt(x, y),
		isOpen: (f) => open.has(f),
		reveal: (f, id) => {
			if (!families.includes(f)) return null;
			if (!open.has(f)) open.set(f, 0);
			const item = layOut(f).items.find(({ n }) => n.id === id);
			if (!item) return null;
			const room = boxOf(f).y1 - boxOf(f).y0;
			open.set(f, Math.min(most(f), Math.max(0, item.y + item.n.h / 2 - room / 2)));
			marked.set(f, id);
			place(f);
			G.frames.requestPaint();
			return item.n;
		},
		canScroll: (x, y, dy) => !!scrolls(x, y, dy),
		scrollAt: (x, y, dy) => {
			const to = scrolls(x, y, dy);
			if (!to) return false;
			open.set(to.f, to.to);
			G.frames.requestPaint();
			return true;
		},
		// A bubble of a cheese in a list, shown at this zoom.
		bubbleAt: (x, y) => {
			const f = openAt(x, y);
			if (!f) return null;
			place(f);
			const s = viewport.screenScale();
			const b = boxOf(f);
			for (const { n } of layOut(f).items)
				for (const bubble of bubblesOf(n))
					if (within(bubble.box, x, y) && within(b, x, y) && shownAt(bubble.box.y1 - bubble.box.y0, s, SHOWN.bubble)) return bubble;
			return null;
		},
	};
};
