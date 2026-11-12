import type { Node } from '../client/base';
import { el, out } from '../render/dom';
import { html as sourcesHtml } from '../render/Sourcing';
import { credit } from '../render/Picture';
import type { Bubble, Drawing, Overlay } from './types';

// The least room, in CSS pixels, between the popover and the pane's edges, and between it and its bubble.
const EDGE = 12;
const GAP = 6;

/* What a bubble says, in a popover grown out of it (see bubbles.ts): on
   the page's own dark ground, in its serif, under its name. A T3 bubble's
   story, its component rendered into the page once (see stories/index.ts);
   a Wikipedia bubble's article as Wikipedia has it, its first paragraph
   and a link to read on, with its photograph and its credit; a Claude
   bubble's what is said of its product and where that is from, as Claude
   has it, with its photograph and its credit. Below its bubble, or above where there is no room below;
   shut by its button, Escape, a tap anywhere, or the picture moving. */
export const makeOverlay = (G: Drawing): Overlay => {
	const { viewport, search } = G;
	const pop = G.figure.querySelector<HTMLElement>('.milk-story')!;
	const body = pop.querySelector<HTMLElement>('.milk-story-body')!;
	const { displayName } = search;

	// Its language's name in English: German, Hebrew.
	const languages = new Intl.DisplayNames(['en'], { type: 'language' });
	/* As Wikipedia has it: under its name the line its articles start with,
	   its first paragraph, the link to read on, and its photograph at the
	   foot in a thumbnail's frame, its credit as its caption. */
	const wikipedia = (n: Node) => {
		const w = n.wikipedia!;
		const on = w.lang === 'en' ? 'Read more on Wikipedia' : `Read more on ${languages.of(w.lang)} Wikipedia`;
		const more = el('p', 'milk-about-source', w.translated ? `Translated from ${languages.of(w.lang)}. ` : '');
		more.append(out(on, w.url));
		const parts: HTMLElement[] = [el('p', 'milk-wiki-from', 'From Wikipedia, the free encyclopedia'), el('p', '', w.lead), more];
		if (n.image) {
			const thumb = el('figure', 'milk-wiki-thumb');
			const img = el('img');
			img.src = n.image.src;
			img.alt = '';
			thumb.append(img, credit(n.image));
			parts.push(thumb);
		}
		return parts;
	};
	/* As Claude has it: under its name the line saying who wrote it, what
	   is said of it and where that is from, its photograph at the foot,
	   rounded, its credit under it, and the line Claude's answers end with. */
	const about = (n: Node) => {
		const parts: HTMLElement[] = [el('p', 'milk-claude-by', 'Written by Claude')];
		if (n.about) parts.push(el('p', '', n.about.text), sourcesHtml(n.about.sources));
		if (n.image) {
			const thumb = el('figure', 'milk-claude-photo');
			const img = el('img');
			img.src = n.image.src;
			img.alt = '';
			thumb.append(img, credit(n.image));
			parts.push(thumb);
		}
		parts.push(el('p', 'milk-claude-note', 'Claude can make mistakes. Please double-check the sources.'));
		return parts;
	};
	// Its name, after Claude's spark on a Claude card.
	const heading = (name: string, kind: Bubble['kind']) => {
		const h = el('h3', '', name);
		if (kind === 'claude') {
			const spark = el('img', 'milk-claude-spark');
			spark.src = '/assets/milk/marks/claude.webp';
			spark.alt = '';
			h.prepend(spark);
		}
		return h;
	};
	const told = (n: Node) => G.figure.querySelector<HTMLTemplateElement>(`template[data-milk-story="${n.id}"]`)!.content.cloneNode(true);

	const open = (b: Bubble) => {
		const n = b.node;
		const says = { t3: () => [told(n)], wikipedia: () => wikipedia(n), claude: () => about(n) }[b.kind]();
		body.replaceChildren(heading(displayName(n), b.kind), ...says);
		body.scrollTop = 0;
		pop.classList.toggle('is-wikipedia', b.kind === 'wikipedia');
		pop.classList.toggle('is-claude', b.kind === 'claude');
		pop.setAttribute('aria-label', b.kind === 't3' ? `A story of ${displayName(n)}` : `About ${displayName(n)}`);

		// Placed by its bubble on the screen, kept within the pane; grown from the bubble.
		const [x0, y0] = viewport.pictureToScreen(b.box.x0, b.box.y0);
		const [x1, y1] = viewport.pictureToScreen(b.box.x1, b.box.y1);
		const { canvas } = viewport;
		const w = pop.offsetWidth;
		const h = pop.offsetHeight;
		const left = Math.max(EDGE, Math.min(x0, viewport.paneWidth - w - EDGE));
		const below = y1 + GAP + h <= viewport.paneHeight - EDGE || y0 - GAP - h < EDGE;
		const top = below ? Math.min(y1 + GAP, Math.max(EDGE, viewport.paneHeight - h - EDGE)) : y0 - GAP - h;
		pop.style.left = `${canvas.offsetLeft + left}px`;
		pop.style.top = `${canvas.offsetTop + top}px`;
		pop.style.transformOrigin = `${(x0 + x1) / 2 - left}px ${(below ? y0 : y1) - top}px`;
		pop.classList.add('is-open');
		pop.inert = false;
		overlay.shown = b;
	};
	const close = () => {
		pop.classList.remove('is-open');
		pop.inert = true;
		overlay.shown = null;
	};
	pop.querySelector('.milk-story-close')!.addEventListener('click', close, { signal: G.signal });
	document.addEventListener('keydown', (e) => e.key === 'Escape' && overlay.shown && close(), { signal: G.signal });
	// A press anywhere but on it or the picture (whose taps the pointer sees to, see pointer.ts).
	document.addEventListener('pointerdown', (e) => overlay.shown && !pop.contains(e.target as globalThis.Node) && e.target !== viewport.canvas && close(), { signal: G.signal });

	const overlay: Overlay = { shown: null, open, close };
	return overlay;
};
