import { type Node } from '../client/base';
import { zoomIdentity } from 'd3-zoom';
import type { Drawing, Selector } from './types';
import { focusOf } from './page';
import { keepLinked } from './link';

/* A product, an example or a step picked out: its arrows lit, and a
   product kept in the address (see link.ts). What is said of it is in its
   bubbles (see bubbles.ts), not here. */
export const makeSelector = (G: Drawing): Selector => {
	const { layout, highlight, camera, search } = G;

	const select = (n: Node | null) => {
		highlight.selected = n;
		highlight.lightArrowsOf(n);
		if (n) keepLinked(n.id);
	};
	// Let go of, and the step picked out with it.
	const close = () => {
		select(null);
		highlight.selectedStep = null;
		highlight.inkStep(null);
	};
	// The arrow into it, inked, and what it is made from and into lit.
	const selectStep = (n: Node) => {
		highlight.selected = n;
		highlight.lightArrowsOf(n);
		highlight.selectedStep = n;
		highlight.inkStep(n);
	};
	// A product named in the words beside it, pressed (see MilkLink).
	document.addEventListener(
		'milk:go',
		(e) => {
			const id = (e as CustomEvent<string>).detail;
			const n = layout.nodes.find((n) => (n.example ? n.label === id : n.id === id));
			if (n) search.goTo(n);
			else console.warn(`MilkGraph: no product or drawn example ${id}`);
		},
		{ signal: G.signal },
	);
	document.addEventListener('keydown', (e) => e.key === 'Escape' && highlight.selected && !G.overlay.shown && e.target !== search.field && close(), { signal: G.signal });

	// Framed with everything made from it, with a margin, and selected.
	const focusOn = (id: string | null, glide: boolean) => {
		const n = id ? layout.nodes.find((n) => n.id === id) : null;
		if (id && !n) console.warn(`MilkGraph: no product ${id} to focus on`);
		if (!n) {
			highlight.selected = null;
			highlight.lightArrowsOf(null);
			camera.glideTo(zoomIdentity, glide);
			return;
		}
		const madeFromIt = new Set([n]);
		for (let grew = true; grew; ) {
			grew = false;
			for (const a of layout.arrows)
				if (madeFromIt.has(a.source) && !madeFromIt.has(a.target)) {
					madeFromIt.add(a.target);
					grew = true;
				}
		}
		highlight.selected = n;
		highlight.lightArrowsOf(n);
		// Nothing made from it: into it alone, as a link to it goes.
		camera.glideTo(madeFromIt.size === 1 ? search.zoomToRead(n) : camera.framing([...madeFromIt], 0.5), glide);
	};
	// Asked by a card of the deck to focus on another product, or the whole.
	const host = G.figure.closest<HTMLElement>('[data-viz-phase]') ?? G.figure.closest<HTMLElement>('[data-viz-stage]');
	host?.addEventListener(
		'viz:props',
		(e) => {
			const focus = focusOf(e);
			if (focus !== undefined) focusOn(focus, true);
		},
		{ signal: G.signal },
	);
	return { select, selectStep, close, focusOn };
};
