import type { Node } from '../client/base';
import { el, out } from '../render/dom';
import { html as sourcesHtml } from '../render/Sourcing';
import { credit } from '../render/Picture';
import type { Box } from '../layout';
import type { Bubble, Drawing, Overlay, Viewport } from './types';

const EDGE = 12;
const GAP = 6;

export const placeBeside = (viewport: Viewport, pop: HTMLElement, box: Box) => {
	const [x0, y0] = viewport.pictureToScreen(box.x0, box.y0);
	const [x1, y1] = viewport.pictureToScreen(box.x1, box.y1);
	const { canvas } = viewport;
	const w = pop.offsetWidth;
	const h = pop.offsetHeight;
	const left = Math.max(EDGE, Math.min(x0, viewport.paneWidth - w - EDGE));
	const below = y1 + GAP + h <= viewport.paneHeight - EDGE || y0 - GAP - h < EDGE;
	const top = Math.max(EDGE, below ? Math.min(y1 + GAP, viewport.paneHeight - h - EDGE) : y0 - GAP - h);
	pop.style.left = `${canvas.offsetLeft + left}px`;
	pop.style.top = `${canvas.offsetTop + top}px`;
	pop.style.transformOrigin = `${(x0 + x1) / 2 - left}px ${(below ? y0 : y1) - top}px`;
};

export const makeOverlay = (G: Drawing): Overlay => {
	const { viewport, search } = G;
	const pop = G.figure.querySelector<HTMLElement>('.milk-story')!;
	const body = pop.querySelector<HTMLElement>('.milk-story-body')!;
	const { displayName } = search;

	const languages = new Intl.DisplayNames(['en'], { type: 'language' });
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
		if (b.kind === 't3' && G.tour?.opensAt(n)) return;
		const says = { t3: () => [told(n)], wikipedia: () => wikipedia(n), claude: () => about(n) }[b.kind]();
		body.replaceChildren(heading(displayName(n), b.kind), ...says);
		body.scrollTop = 0;
		pop.classList.toggle('is-wikipedia', b.kind === 'wikipedia');
		pop.classList.toggle('is-claude', b.kind === 'claude');
		pop.setAttribute('aria-label', b.kind === 't3' ? `A story of ${displayName(n)}` : `About ${displayName(n)}`);

		placeBeside(viewport, pop, b.box);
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
	document.addEventListener('pointerdown', (e) => overlay.shown && !pop.contains(e.target as globalThis.Node) && e.target !== viewport.canvas && close(), { signal: G.signal });

	const overlay: Overlay = { shown: null, open, close };
	return overlay;
};
