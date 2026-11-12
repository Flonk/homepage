import { type Node, MAX_ZOOM } from '../client/base';
import { zoom, type ZoomTransform } from 'd3-zoom';
import type { Camera, Drawing } from './types';

const GLIDE_MS = 750;
// How long after the last zoom or pan the picture counts as still again.
const STILL_AFTER_MS = 150;

/* Looked round as a map is: the wheel or a pinch to zoom, a drag on the
   ground or a node to pan, a double-click or double-tap to zoom in. */
export const makeCamera = (G: Drawing): Camera => {
	const { viewport } = G;
	let stillTimer = 0;
	G.signal.addEventListener('abort', () => clearTimeout(stillTimer));
	/* The wheel over a table's list scrolls it, not the picture, while it
	   has further to go; and a finger dragged on it (see cheeseList.ts). */
	const pictureAt = (clientX: number, clientY: number) => {
		const rect = viewport.canvas.getBoundingClientRect();
		return viewport.screenToPicture(clientX - rect.left, clientY - rect.top);
	};
	const wheelDy = (e: WheelEvent) => (e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * viewport.paneHeight : e.deltaY);
	const scrollsList = (e: WheelEvent) => {
		const { x, y } = pictureAt(e.clientX, e.clientY);
		return !e.ctrlKey && G.cheeseList.canScroll(x, y, wheelDy(e));
	};
	viewport.canvas.addEventListener(
		'wheel',
		(e) => {
			if (!scrollsList(e)) return;
			e.preventDefault();
			const { x, y } = pictureAt(e.clientX, e.clientY);
			G.cheeseList.scrollAt(x, y, wheelDy(e));
		},
		{ passive: false, signal: G.signal },
	);
	// One finger on a list: its scroll, not a pan; two still pinch.
	const onList = (e: TouchEvent) => {
		if (e.touches.length !== 1) return false;
		const { x, y } = pictureAt(e.touches[0].clientX, e.touches[0].clientY);
		return G.cheeseList.covers(x, y);
	};
	let fingerY: number | null = null;
	viewport.canvas.addEventListener('touchstart', (e) => (fingerY = onList(e) ? e.touches[0].clientY : null), { passive: true, signal: G.signal });
	viewport.canvas.addEventListener(
		'touchmove',
		(e) => {
			if (fingerY === null || e.touches.length !== 1) return;
			e.preventDefault();
			const t = e.touches[0];
			const { x, y } = pictureAt(t.clientX, t.clientY);
			G.cheeseList.scrollAt(x, y, fingerY - t.clientY);
			fingerY = t.clientY;
		},
		{ passive: false, signal: G.signal },
	);
	viewport.canvas.addEventListener('touchend', () => (fingerY = null), { passive: true, signal: G.signal });
	const zoomBehavior = zoom<HTMLCanvasElement, unknown>()
		.scaleExtent([0.5, MAX_ZOOM])
		// As d3 has it, but not the wheel over a list, which scrolls it; a pinch (the wheel with ctrl) still zooms.
		.filter((e) => (!e.ctrlKey || e.type === 'wheel') && !e.button && !(e.type === 'wheel' && scrollsList(e)) && !(e.type === 'touchstart' && onList(e)))
		.on('zoom', (e) => {
			viewport.zoom = e.transform;
			if (G.pointer.shownRemark) G.pointer.showRemark(null);
			if (G.overlay.shown) G.overlay.close();
			G.frames.moving = true;
			clearTimeout(stillTimer);
			stillTimer = window.setTimeout(() => {
				G.frames.moving = false;
				G.frames.requestPaint();
			}, STILL_AFTER_MS);
			G.frames.requestPaint();
		});
	return {
		zoomBehavior,
		glideTo: (to: ZoomTransform, glide = true) => viewport.canvasSelection.transition().duration(glide ? GLIDE_MS : 0).call(zoomBehavior.transform, to),
		framing: (nodes: Node[], least: number) => {
			const x0 = Math.min(...nodes.map((d) => d.x - d.w / 2));
			const x1 = Math.max(...nodes.map((d) => d.x + d.w / 2));
			const y0 = Math.min(...nodes.map((d) => d.y - d.h / 2));
			const y1 = Math.max(...nodes.map((d) => d.y + d.h / 2));
			const fits = Math.min((0.9 * viewport.paneWidth) / (viewport.fitScale * (x1 - x0)), (0.9 * viewport.paneHeight) / (viewport.fitScale * (y1 - y0)));
			return viewport.zoomCentredOn((x0 + x1) / 2, (y0 + y1) / 2, Math.min(MAX_ZOOM, Math.max(least, fits)));
		},
	};
};
