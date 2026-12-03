import { type Node } from '../client/base';
import { zoomIdentity, type ZoomTransform } from 'd3-zoom';
import type { Drawing, Selector } from './types';
import { focusOf } from './page';
import { keepLinked } from './link';

export const makeSelector = (G: Drawing): Selector => {
	const { layout, highlight, camera, search } = G;

	const select = (n: Node | null) => {
		highlight.selected = n;
		highlight.lightArrowsOf(n);
		if (n) keepLinked(n.id);
	};
	const close = () => {
		select(null);
		highlight.selectedStep = null;
		highlight.inkStep(null);
	};
	const selectStep = (n: Node) => {
		highlight.selected = n;
		highlight.lightArrowsOf(n);
		highlight.selectedStep = n;
		highlight.inkStep(n);
	};
	document.addEventListener(
		'milk:go',
		(e) => {
			const id = (e as CustomEvent<string>).detail;
			const n = layout.nodes.find((n) => n.id === id) ?? layout.nodes.find((n) => n.example && n.label === id);
			if (n) search.goTo(n);
			else console.warn(`MilkGraph: no product or drawn example ${id}`);
		},
		{ signal: G.signal },
	);
	document.addEventListener('keydown', (e) => e.key === 'Escape' && highlight.selected && !G.overlay.shown && e.target !== search.field && close(), { signal: G.signal });

	const framingOf = (n: Node | null) => {
		if (!n) return zoomIdentity;
		const madeFromIt = new Set([n]);
		for (let grew = true; grew; ) {
			grew = false;
			for (const a of layout.arrows)
				if (madeFromIt.has(a.source) && !madeFromIt.has(a.target)) {
					madeFromIt.add(a.target);
					grew = true;
				}
		}
		return madeFromIt.size === 1 ? search.zoomToRead(n) : camera.framing([...madeFromIt], 0.5);
	};
	const focusOn = (id: string | null, glide: boolean, to?: ZoomTransform) => {
		const n = id ? (layout.nodes.find((n) => n.id === id) ?? null) : null;
		if (id && !n) console.warn(`MilkGraph: no product ${id} to focus on`);
		highlight.selected = n;
		highlight.lightArrowsOf(n);
		camera.glideTo(to ?? framingOf(n), glide);
	};
	const host = G.figure.closest<HTMLElement>('[data-viz-phase]') ?? G.figure.closest<HTMLElement>('[data-viz-stage]');
	host?.addEventListener(
		'viz:props',
		(e) => {
			const focus = focusOf(e);
			if (focus !== undefined) focusOn(focus, true);
		},
		{ signal: G.signal },
	);
	return { select, selectStep, close, focusOn, framingOf };
};
