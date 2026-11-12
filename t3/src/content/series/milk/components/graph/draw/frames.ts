import { spacing, type Arrow, type Node } from '../client/base';
import type { Box } from '../layout';
import type { Pen } from '../render/canvas';
import { pixelRatio } from '../../../../../../lib/canvas';
import type { Drawing, FramePainter } from './types';
import { makeTiles } from './tiles';

// The overview's longest side, in pixels.
const OVERVIEW_PX = 4096;
// Of the overview, so many sprites drawn at a time when the page has a moment: never so many that a frame waits on them.
const OVERVIEW_AT_ONCE = 16;

/* Painting a frame of what is in sight: the picture plain, from the
   overview zoomed far out and from tiles of it closer in (see tiles.ts);
   and over it what is lit, selected or hovered, drawn afresh, which is
   little: the lit arrows and the words and chains on them, the selected
   pill and its marks, a bubble off the ground. */
export const makeFramePainter = (G: Drawing): FramePainter => {
	const { signal, layout, viewport, highlight, pillPainter, sprites } = G;
	const colours = G.appearance.colours;
	const { ctx, canvas } = viewport;

	// An arrow filled, and edged in a hairline of its own colour, at a zoom.
	const setArrowStroke = (g: Pen, s: number) => {
		g.lineJoin = 'round';
		g.lineWidth = 1 / s;
	};
	const fillArrow = (g: Pen, a: Arrow, colour: string) => {
		const outline = layout.arrowOutline.get(a)!;
		g.fillStyle = g.strokeStyle = colour;
		g.fill(outline);
		g.stroke(outline);
	};

	/* The whole of it, drawn plain once into a single image when there is
	   nothing else to do: zoomed out so far that it is as sharp as the
	   screen, painted as that one image; closer in, what stands in for a
	   tile not drawn yet, when nothing nearer does. */
	const box = viewport.framedBox;
	const overviewScale = OVERVIEW_PX / Math.max(box.width, box.height);
	let overview: ImageBitmap | null = null;
	let overviewTimer = 0;
	const buildOverview = () => {
		cancelIdleCallback(overviewTimer);
		const { canvas: image, g } = sprites.offscreenCanvas(box.width * overviewScale, box.height * overviewScale, overviewScale, box.x, box.y);
		let whole = true;
		const todo: (() => void)[] = [
			() => {
				setArrowStroke(g, overviewScale);
				for (const a of layout.arrows) fillArrow(g, a, colours.line);
			},
			() => pillPainter.drawMilk(g, layout.root, overviewScale / viewport.pixelRatio),
			...sprites.allSprites().map((p) => () => {
				if (p.draw(g, overviewScale / viewport.pixelRatio) === false) whole = false;
			}),
		].reverse();
		const drawSome = (deadline: IdleDeadline) => {
			// Kept waiting past its timeout, still only a little at a time, so as not to hold up a frame.
			highlight.drawPlain(() => {
				for (let done = 0; todo.length && (deadline.timeRemaining() > 2 || (deadline.didTimeout && done < OVERVIEW_AT_ONCE)); done++) todo.pop()!();
			});
			if (todo.length) {
				overviewTimer = requestIdleCallback(drawSome, { timeout: 1000 });
				return;
			}
			overview?.close();
			overview = image.transferToImageBitmap();
			requestPaint();
			// A photograph or flag not yet in: built again once they are.
			if (!whole) overviewTimer = window.setTimeout(buildOverview, 1500) as unknown as number;
		};
		overviewTimer = requestIdleCallback(drawSome, { timeout: 1000 });
	};
	signal.addEventListener('abort', () => {
		cancelIdleCallback(overviewTimer);
		clearTimeout(overviewTimer);
	});

	const tiles = makeTiles(G, { setArrowStroke, fillArrow }, () => (overview ? { image: overview, scale: overviewScale } : null));

	// The selected pill and its marks, over the rest.
	const drawSelectedOnTop = (s: number) => {
		const { selected } = highlight;
		if (selected && selected !== layout.root) for (const sprite of sprites.pillSpritesOf([selected])) sprite.draw(ctx, s);
	};

	const paintNow = () => {
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		const s = viewport.screenScale();
		const dpr = viewport.pixelRatio;
		const [ox, oy] = viewport.pictureToScreen(0, 0);
		ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
		ctx.letterSpacing = `${spacing}px`;
		ctx.imageSmoothingQuality = 'high';
		const topLeft = viewport.screenToPicture(0, 0);
		const bottomRight = viewport.screenToPicture(viewport.paneWidth, viewport.paneHeight);
		const view: Box = { x0: topLeft.x, y0: topLeft.y, x1: bottomRight.x, y1: bottomRight.y };
		const inSight = (b: Box) => b.x1 >= view.x0 && b.x0 <= view.x1 && b.y1 >= view.y0 && b.y0 <= view.y1;

		// The picture plain: zoomed out, the overview; closer in, its tiles.
		const far = !!overview && s * dpr <= overviewScale;
		if (far) ctx.drawImage(overview!, box.x, box.y, box.width, box.height);
		else tiles.paint(ctx, s, view);
		// Tables switched to their lists, over them; and every table's switch.
		G.cheeseList.paint(ctx, s, view);

		// Over it, what is lit.
		setArrowStroke(ctx, s);
		for (const a of highlight.litArrows) if (inSight(layout.arrowBox.get(a)!)) fillArrow(ctx, a, colours.litLine);
		// The step labels on a lit arrow drawn again over it, and the branch points', a split's step and chain being on the double arrow before it parts.
		const relabel = new Set<Node>();
		for (const a of highlight.litArrows)
			for (let n: Node | undefined = a.target; n && n !== a.source; n = layout.parent.get(n)) relabel.add(n);
		if (highlight.inkedStep) relabel.add(highlight.inkedStep);
		/* As legible as the picture under them has them: the overview is drawn
		   sharper than the screen, so a chain it shows is drawn again over its
		   lit arrow, not left under it. */
		const asUnder = far ? Math.max(s, overviewScale / dpr) : s;
		for (const n of relabel) {
			if (layout.hasStepLabel(n) && inSight(layout.stepLabelBox(n))) pillPainter.drawStepLabel(ctx, n, asUnder);
			if (layout.hasCardChain(n) && inSight(layout.cardChainOf(n).area)) pillPainter.drawCardChain(ctx, n, asUnder);
		}
		drawSelectedOnTop(s);
		// A bubble off the ground, over its copy on the ground (see rise in pointer.ts).
		for (const b of G.pointer.raised.keys()) G.markPainter.drawBubble(ctx, b, s);
	};
	let paintQueued = false;
	const requestPaint = () => {
		if (paintQueued) return;
		paintQueued = true;
		requestAnimationFrame(() => {
			paintQueued = false;
			if (!signal.aborted) paintNow();
		});
	};

	/* As big as the pane, in the screen's own pixels; and as the pane
	   changes size, the point that was in its middle kept in its middle. */
	const sizeToPane = () => {
		const w = canvas.clientWidth;
		const h = canvas.clientHeight;
		const was = viewport.pixelRatio;
		viewport.pixelRatio = pixelRatio();
		// Tiles are drawn in the screen's pixels: on a screen with more to them, drawn again.
		if (viewport.pixelRatio !== was) tiles.forget();
		if (canvas.width !== Math.round(w * viewport.pixelRatio) || canvas.height !== Math.round(h * viewport.pixelRatio)) {
			canvas.width = Math.round(w * viewport.pixelRatio);
			canvas.height = Math.round(h * viewport.pixelRatio);
		}
		// Only a real change moves the picture: anything else would cut short a glide under way.
		if (!w || !h || (w === viewport.paneWidth && h === viewport.paneHeight)) return;
		const middleWas = viewport.screenToPicture(viewport.paneWidth / 2, viewport.paneHeight / 2);
		viewport.paneWidth = w;
		viewport.paneHeight = h;
		viewport.refit();
		viewport.canvasSelection.call(G.camera.zoomBehavior.transform, viewport.zoomCentredOn(middleWas.x, middleWas.y, viewport.zoom.k));
		paintNow();
	};
	const resizeObserver = new ResizeObserver(sizeToPane);
	signal.addEventListener('abort', () => resizeObserver.disconnect());

	const frames: FramePainter = {
		paintNow,
		requestPaint,
		sizeToPane,
		resizeObserver,
		moving: false,
		buildOverview,
	};
	return frames;
};
