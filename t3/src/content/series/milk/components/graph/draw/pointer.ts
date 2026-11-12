import type { Node } from '../client/base';
import type { Box } from '../layout';
import { said as regionsSaid } from '../render/Regions';
import { said as animalsSaid } from '../render/Beasts';
import { SEAL } from '../render/Cheese';
import { SHOWN } from '../settings';
import type { Bubble, Drawing, Hit, Pointer, Remark } from './types';

// How wide, in screen pixels, the unseen band along an arrow is that hovers or clicks it.
const ARROW_HIT_WIDTH = 14;

const within = (b: Box, x: number, y: number) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1;

/* Hovering and clicking: what is under the pointer is lit, its hint
   given as the canvas's title, a remark's mark said in a tip; clicked,
   a pill or step is picked out, and a bubble opens what it says. */
export const makePointer = (G: Drawing): Pointer => {
	const { layout, viewport, highlight, markPainter } = G;
	const { canvas } = viewport;

	/* A pill (milk a circle), a remark's mark, or failing those a step with
	   something to tell: its card chain, its label, or a band along its
	   arrow. A flag, an animal, a seal or a photograph gives its hint. */
	const hitTest = (e: MouseEvent): Hit => {
		const rect = canvas.getBoundingClientRect();
		const sx = e.clientX - rect.left;
		const sy = e.clientY - rect.top;
		const { x, y } = viewport.screenToPicture(sx, sy);
		const s = viewport.screenScale();
		// Over a table's list nothing under it is pointed at (see cheeseList.ts).
		if (G.cheeseList.covers(x, y)) return { pill: null, step: null, hint: '', remark: null, bubble: null };
		let hint = '';
		// Within a round mark, or so much further out.
		const hit = (m: { x: number; y: number; r: number }, slack = 1) => Math.hypot(x - m.x, y - m.y) <= m.r * slack;
		// Only those near the pointer, their marks reaching a little past their edges.
		const near = layout.nodesWithPills.filter((d) => d === layout.root || (Math.abs(x - d.x) <= d.w / 2 + d.h && Math.abs(y - d.y) <= d.h * 1.5));
		// The last said wins: a seal over animals over flags.
		for (const d of near) {
			if (d.regions?.length && markPainter.flagSpots(d).some((f) => within(f, x, y))) hint = regionsSaid(d.regions);
			if (d.beasts?.length && markPainter.animalSpots(d).some((b) => within(b, x, y))) hint = animalsSaid(d.beasts);
			if (d.protected && hit(markPainter.sealSpot(d))) hint = SEAL[d.protected] ?? d.protected;
		}
		// A remark on a pill near, a little past its mark, to be tapped.
		const remark =
			near.flatMap((d) => (d.unsure ? markPainter.remarksOf(d) : [])).find((m) => hit(m, 1.3)) ??
			null;
		// A bubble shown at this zoom (see drawBubble), over everything; the last drawn, over the others.
		const bubble = G.bubbles.findLast((b) => within(b.box, x, y) && (b.box.y1 - b.box.y0) * s >= SHOWN.bubble) ?? null;
		let pill: Node | null = null;
		for (let i = near.length - 1; i >= 0 && !pill && !remark && !bubble; i--) {
			const d = near[i];
			const over = d === layout.root ? Math.hypot(x - d.x, y - d.y) <= layout.milkRadius : Math.abs(x - d.x) <= d.w / 2 && Math.abs(y - d.y) <= d.h / 2;
			if (!over) continue;
			pill = d;
			if (!hint && d.image && x <= d.x - d.w / 2 + layout.photoSize(d)) hint = d.image.credit;
		}
		let step: Node | null = null;
		if (!pill && !remark && !bubble) {
			step =
				layout.nodesWithCardChain.find((n) => layout.hasStepDetails(n) && within(layout.cardChainOf(n).area, x, y)) ??
				layout.nodesWithStepLabel.find((n) => layout.hasStepDetails(n) && !layout.hasCardChain(n) && within(layout.stepLabelBox(n), x, y)) ??
				null;
			if (!step) {
				const [ox, oy] = viewport.pictureToScreen(0, 0);
				viewport.ctx.setTransform(s, 0, 0, s, ox, oy);
				viewport.ctx.lineWidth = ARROW_HIT_WIDTH;
				step = layout.clickableArrows.find((a) => viewport.ctx.isPointInStroke(layout.arrowCentreLine.get(a)!, sx, sy))?.target ?? null;
			}
		}
		return { pill, step, hint, remark, bubble };
	};

	// Gone once the picture moves.
	const tip = G.figure.querySelector<HTMLElement>('.milk-note')!;
	const showRemark = (r: Remark | null, pin = false) => {
		pointer.shownRemark = r;
		pointer.remarkPinned = !!r && pin;
		tip.hidden = !r;
		if (!r) return;
		tip.textContent = r.text;
		const [x, y] = viewport.pictureToScreen(r.x, r.y);
		tip.style.left = `${canvas.offsetLeft + x}px`;
		tip.style.top = `${canvas.offsetTop + y + r.r * viewport.screenScale()}px`;
	};
	const pointer: Pointer = { hitTest, showRemark, shownRemark: null, remarkPinned: false, hovered: { pill: null, step: null, bubble: null }, raised: new Map() };

	/* A bubble rising as it is hovered and settling as it is left: how far
	   up each is, 0 to 1 (eased in drawBubble). Off the ground it is drawn
	   over the rest every frame, over its copy on the ground (see frames.ts). */
	const RISE_MS = 160;
	let rising = 0;
	const rise = (bubble: Bubble | null) => {
		if (bubble && !pointer.raised.has(bubble)) pointer.raised.set(bubble, 0);
		let last = performance.now();
		const tick = (now: number) => {
			if (G.signal.aborted) return;
			// A frame's time can be a little before the moment it was asked for.
			const step = Math.max(0, now - last) / RISE_MS;
			last = now;
			const aim = (b: Bubble) => (b === pointer.hovered.bubble ? 1 : 0);
			for (const [b, v] of pointer.raised) {
				const next = aim(b) > v ? Math.min(1, v + step) : Math.max(0, v - step);
				if (next > 0 || aim(b)) pointer.raised.set(b, next);
				else pointer.raised.delete(b);
			}
			G.frames.requestPaint();
			rising = [...pointer.raised].some(([b, v]) => v !== aim(b)) ? requestAnimationFrame(tick) : 0;
		};
		if (!rising) rising = requestAnimationFrame(tick);
	};

	canvas.addEventListener(
		'pointermove',
		(e) => {
			if (e.pointerType !== 'mouse' || e.buttons) return;
			const { pill, step, hint, remark, bubble } = hitTest(e);
			if (!pointer.remarkPinned && !markPainter.sameRemark(remark, pointer.shownRemark)) showRemark(remark);
			if (pill !== pointer.hovered.pill) highlight.lightArrowsOf(pill ?? highlight.selected);
			if (step !== pointer.hovered.step && !highlight.selectedStep) highlight.inkStep(step);
			const bubbleChanged = bubble !== pointer.hovered.bubble;
			pointer.hovered = { pill, step, bubble };
			if (bubbleChanged) rise(bubble);
			canvas.style.cursor = bubble || step || remark || pill?.link ? 'pointer' : '';
			canvas.title = hint;
		},
		{ signal: G.signal },
	);
	canvas.addEventListener(
		'pointerleave',
		() => {
			if (!pointer.remarkPinned) showRemark(null);
			if (pointer.hovered.pill) highlight.lightArrowsOf(highlight.selected);
			if (pointer.hovered.step && !highlight.selectedStep) highlight.inkStep(null);
			const wasOver = pointer.hovered.bubble;
			pointer.hovered = { pill: null, step: null, bubble: null };
			if (wasOver) rise(null);
		},
		{ signal: G.signal },
	);
	canvas.addEventListener(
		'click',
		(e) => {
			// A table's switch flipped, and nothing else.
			const rect = canvas.getBoundingClientRect();
			const at = viewport.screenToPicture(e.clientX - rect.left, e.clientY - rect.top);
			if (G.cheeseList.toggleAt(at.x, at.y)) return;
			// A bubble of a cheese in a list opens what it says, as any other does.
			const listed = G.cheeseList.bubbleAt(at.x, at.y);
			if (listed) {
				if (G.overlay.shown) G.overlay.close();
				return G.overlay.open(listed);
			}
			const { pill, step, remark, bubble } = hitTest(e);
			/* A bubble opens what it says. Open, a tap anywhere only shuts it, as
			   a popover is shut; on another bubble, that one opens. */
			const wasOpen = G.overlay.shown;
			if (wasOpen) G.overlay.close();
			if (bubble && bubble !== wasOpen) return G.overlay.open(bubble);
			if (wasOpen) return;
			// A remark's mark only says it, pinned; tapped again, unpinned.
			if (remark) return showRemark(markPainter.sameRemark(pointer.shownRemark, remark) && pointer.remarkPinned ? null : remark, true);
			showRemark(null);
			// A link only goes to the product it is of, lit.
			if (pill?.link) G.search.goTo(pill);
			else if (pill) G.selector.select(pill);
			else if (step) G.selector.selectStep(step);
			else G.selector.close();
		},
		{ signal: G.signal },
	);
	return pointer;
};
