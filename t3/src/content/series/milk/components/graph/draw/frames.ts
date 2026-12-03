import { spacing, type Arrow, type Node } from '../client/base';
import type { Box } from '../layout';
import type { Pen } from '../render/canvas';
import { pixelRatio } from '../../../../../../lib/canvas';
import type { Drawing, FramePainter, Sprite } from './types';
import { makeTiles } from './tiles';
import { makeGrid } from './grid';

const OVERVIEW_PX = 4096;
const OVERVIEW_AT_ONCE = 16;
const GLOW = 'oklch(0.86 0.15 85 / 0.9)';

export const makeFramePainter = (G: Drawing): FramePainter => {
	const { signal, layout, viewport, highlight, pillPainter, sprites } = G;
	const colours = G.appearance.colours;
	const { ctx, canvas } = viewport;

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
			if (!whole) overviewTimer = window.setTimeout(buildOverview, 1500) as unknown as number;
		};
		overviewTimer = requestIdleCallback(drawSome, { timeout: 1000 });
	};
	signal.addEventListener('abort', () => {
		cancelIdleCallback(overviewTimer);
		clearTimeout(overviewTimer);
	});

	const framed = viewport.framedBox;
	const allSprites = sprites.allSprites();
	const drawOrder = new Map(allSprites.map((p, i) => [p, i]));
	const spriteGrid = makeGrid(allSprites, (p) => p.box, { x0: framed.x, y0: framed.y, x1: framed.x + framed.width, y1: framed.y + framed.height });

	const tiles = makeTiles(G, { setArrowStroke, fillArrow }, () => (overview ? { image: overview, scale: overviewScale } : null));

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

		const far = !!overview && s * dpr <= overviewScale;
		if (far) ctx.drawImage(overview!, box.x, box.y, box.width, box.height);
		else tiles.paint(ctx, s, view);
		G.cheeseList.paint(ctx, s, view);

		setArrowStroke(ctx, s);
		const covered = new Set<Sprite>();
		for (const a of highlight.litArrows) {
			const b = layout.arrowBox.get(a)!;
			if (!inSight(b)) continue;
			fillArrow(ctx, a, colours.litLine);
			for (const p of spriteGrid.over(b)) if (inSight(p.box)) covered.add(p);
		}
		for (const p of covered) for (const q of spriteGrid.over(p.box)) if (inSight(q.box)) covered.add(q);
		for (const p of [...covered].sort((a, z) => drawOrder.get(a)! - drawOrder.get(z)!)) p.draw(ctx, s);
		const relabel = new Set<Node>();
		for (const a of highlight.litArrows)
			for (let n: Node | undefined = a.target; n && n !== a.source; n = layout.parent.get(n)) relabel.add(n);
		if (highlight.inkedStep) relabel.add(highlight.inkedStep);
		const asUnder = far ? Math.max(s, overviewScale / dpr) : s;
		for (const n of relabel) {
			if (layout.hasStepLabel(n) && inSight(layout.stepLabelBox(n))) pillPainter.drawStepLabel(ctx, n, asUnder);
			if (layout.hasCardChain(n) && inSight(layout.cardChainOf(n).area)) pillPainter.drawCardChain(ctx, n, asUnder);
		}
		const glowing = G.tour?.glowing();
		if (glowing && inSight(layout.pillShadowBox(glowing))) {
			ctx.save();
			ctx.shadowColor = GLOW;
			ctx.shadowBlur = 26 * dpr;
			ctx.fillStyle = GLOW;
			ctx.beginPath();
			if (glowing === layout.root) ctx.arc(glowing.x, glowing.y, layout.milkRadius, 0, Math.PI * 2);
			else ctx.roundRect(glowing.x - glowing.w / 2, glowing.y - glowing.h / 2, glowing.w, glowing.h, glowing.h * 0.2);
			ctx.fill();
			ctx.fill();
			ctx.restore();
			if (glowing !== layout.root) for (const sprite of sprites.pillSpritesOf([glowing])) sprite.draw(ctx, s);
		}
		drawSelectedOnTop(s);
		if (inSight(layout.pillShadowBox(layout.root))) pillPainter.drawMilk(ctx, layout.root, s);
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

	const sizeToPane = () => {
		const w = canvas.clientWidth;
		const h = canvas.clientHeight;
		const was = viewport.pixelRatio;
		viewport.pixelRatio = pixelRatio();
		if (viewport.pixelRatio !== was) tiles.forget();
		if (canvas.width !== Math.round(w * viewport.pixelRatio) || canvas.height !== Math.round(h * viewport.pixelRatio)) {
			canvas.width = Math.round(w * viewport.pixelRatio);
			canvas.height = Math.round(h * viewport.pixelRatio);
		}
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
