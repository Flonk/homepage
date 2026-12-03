import type { Node } from '../client/base';
import type { Drawing, Tour } from './types';

type Chapter = { href: string; title: string; fullTitle: string; count: number };
type Stop = { el: HTMLElement; at: string | null; chapter: Chapter; k: number };
type State = { root: HTMLElement; stops: Stop[]; index: number; open: boolean; fresh: boolean };
type Move = 'glide' | 'jump' | 'stay';

const CORNER = 64;
const EDGE = 12;
const GAP = 4;
const TAIL = 10;
const LEAST = 0.3;
const MORPH_MS = 380;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const between = (from: DOMRect, to: DOMRect, scale: number) =>
	`translate(${(from.left - to.left) / scale}px, ${(from.top - to.top) / scale}px) scale(${from.width / to.width}, ${from.height / to.height})`;
const states = new WeakMap<HTMLElement, State>();
const samePath = (a: string, b: string) => a.replace(/\/$/, '') === b.replace(/\/$/, '');

export const tourOf = (): State | null => {
	const root = document.querySelector<HTMLElement>('[data-tour]');
	if (!root) return null;
	const known = states.get(root);
	if (known) return known;
	const stops = [...root.querySelectorAll<HTMLElement>('[data-tour-chapter]')].flatMap((c) => {
		const els = [...c.querySelectorAll<HTMLElement>('[data-tour-stop]')];
		const chapter = { href: c.dataset.href!, title: c.dataset.title!, fullTitle: c.dataset.fullTitle!, count: els.length };
		return els.map((el, k) => ({ el, at: el.dataset.at ?? null, chapter, k }));
	});
	const first = Math.max(0, stops.findIndex((s) => samePath(s.chapter.href, location.pathname)));
	const asked = Number(location.hash.slice(1));
	const within = Number.isInteger(asked) && asked > 1 ? Math.min(asked, stops[first]?.chapter.count ?? 1) - 1 : 0;
	const index = first + within;
	const state = { root, stops, index, open: index > 0, fresh: index === 0 };
	states.set(root, state);
	return state;
};

export const makeTour = (G: Drawing): (Tour & { start(move: boolean): void; anchor(): string | null }) | undefined => {
	const state = tourOf();
	const pop = G.figure.querySelector<HTMLElement>('.milk-stop');
	if (!state || !pop || !state.stops.length) return;
	const body = pop.querySelector<HTMLElement>('.milk-stop-body')!;
	const resume = G.figure.querySelector<HTMLButtonElement>('.milk-stop-resume')!;
	const say = resume.querySelector<HTMLElement>('.milk-stop-say')!;
	const { stops } = state;
	const { layout, viewport, signal } = G;

	const nodeOf = (s: Stop) => (s.at && layout.nodes.find((n) => n.id === s.at)) || layout.root;
	const fullAt = new Map<Node, number>();
	const fullZoom = (n: Node) => {
		if (!fullAt.has(n)) fullAt.set(n, G.selector.framingOf(n === layout.root ? null : n).k);
		return fullAt.get(n)!;
	};
	const aimAt = (n: Node) => {
		const k = fullZoom(n);
		const half = (n === layout.root ? layout.milkRadius : n.h / 2) * viewport.fitScale * k;
		const wanted = EDGE + pop.offsetHeight + TAIL + GAP + half;
		const lowest = viewport.paneHeight - CORNER - EDGE - half;
		const cy = Math.max(viewport.paneHeight / 2, Math.min(wanted, lowest));
		return viewport.zoomCentredOn(n.x, n.y, k, viewport.paneWidth / 2, cy);
	};
	let scale = 1;
	let justShown = false;
	const place = () => {
		if (!state.open) return;
		const n = nodeOf(stops[state.index]);
		scale = Math.min(1, viewport.zoom.k / fullZoom(n));
		const half = n === layout.root ? layout.milkRadius : n.h / 2;
		const [cx, top] = viewport.pictureToScreen(n.x, n.y - half);
		const [, bottom] = viewport.pictureToScreen(n.x, n.y + half);
		const w = pop.offsetWidth;
		const h = pop.offsetHeight;
		const roomAbove = top - GAP - EDGE;
		const roomBelow = viewport.paneHeight - CORNER - bottom - GAP;
		const above = roomAbove >= (h + TAIL) * scale || roomAbove >= roomBelow;
		const room = above ? roomAbove : roomBelow;
		if ((h + TAIL) * scale > room) scale = Math.min(scale, Math.max(LEAST, room / (h + TAIL)));
		const tall = (h + TAIL) * scale;
		const left = Math.max(EDGE, Math.min(cx - (w * scale) / 2, viewport.paneWidth - w * scale - EDGE));
		const y = above ? top - GAP - tall : bottom + GAP + TAIL * scale;
		const at = Math.max(EDGE, Math.min(y, viewport.paneHeight - CORNER - h * scale));
		const { canvas } = viewport;
		pop.style.left = `${canvas.offsetLeft + left}px`;
		pop.style.top = `${canvas.offsetTop + at}px`;
		pop.style.transformOrigin = '0 0';
		pop.style.setProperty('--stop-scale', String(scale));
		pop.style.setProperty('--tail-x', `${Math.max(TAIL * 2.5, Math.min(w - TAIL * 2.5, (cx - left) / scale))}px`);
		pop.classList.toggle('is-below', !above);
	};

	const where = (s: Stop) => `${s.chapter.title} ${s.k + 1}/${s.chapter.count}`;
	const fill = (i: number) => {
		const s = stops[i];
		const before = stops[i - 1];
		const after = stops[i + 1];
		const prev = s.el.querySelector<HTMLButtonElement>('[data-tour-prev]')!;
		const next = s.el.querySelector<HTMLButtonElement>('[data-tour-next]')!;
		s.el.querySelector<HTMLElement>('[data-tour-count]')!.textContent = where(s);
		prev.disabled = !before;
		next.disabled = !after;
		const prevChapter = before && before.chapter !== s.chapter;
		const nextChapter = after && after.chapter !== s.chapter;
		prev.textContent = prevChapter ? `‹ ${before.chapter.title}` : '‹';
		next.textContent = nextChapter ? `${after.chapter.title} ›` : '›';
		prev.classList.toggle('is-chapter', !!prevChapter);
		next.classList.toggle('is-chapter', !!nextChapter);
		prev.setAttribute('aria-label', prevChapter ? `Back to ${before.chapter.title}` : 'Previous slide');
		next.setAttribute('aria-label', nextChapter ? `On to ${after.chapter.title}` : 'Next slide');
	};
	const remember = (s: Stop) => {
		const url = new URL(location.href);
		url.pathname = s.chapter.href;
		url.hash = s.k ? `${s.k + 1}` : '';
		if (s.at) url.searchParams.set('node', s.at);
		else url.searchParams.delete('node');
		if (url.href !== location.href) history.replaceState(history.state, '', url);
		document.title = s.chapter.fullTitle;
	};

	const show = (i: number, move: Move) => {
		state.index = i;
		state.open = true;
		const s = stops[i];
		const was = body.firstElementChild as HTMLElement | null;
		if (was && was !== s.el) {
			was.hidden = true;
			state.root.append(was);
		}
		for (const o of s.el.querySelectorAll<HTMLElement>('[data-viz-overlay]')) {
			o.dataset.vizActive = 'true';
			o.inert = false;
		}
		s.el.hidden = false;
		if (was !== s.el) body.replaceChildren(s.el);
		fill(i);
		pop.classList.toggle('is-wide', s.el.hasAttribute('data-wide'));
		pop.scrollTop = 0;
		pop.getAnimations().forEach((a) => a.cancel());
		const from = !resume.hidden && !still() && move !== 'stay' ? resume.getBoundingClientRect() : null;
		if (from) pop.classList.add('is-morphing');
		pop.classList.add('is-open');
		pop.inert = false;
		state.fresh = false;
		justShown = true;
		setTimeout(() => (justShown = false));
		G.frames.requestPaint();
		remember(s);
		const n = nodeOf(s);
		if (move !== 'stay') G.selector.focusOn(n === layout.root ? null : n.id, move === 'glide', aimAt(n));
		place();
		if (!from) {
			resume.hidden = true;
			return;
		}
		const to = pop.getBoundingClientRect();
		const shape = { transformOrigin: '0 0' };
		pop
			.animate([{ ...shape, transform: between(from, to, scale), opacity: 0 }, { opacity: 1, offset: 0.3 }, { ...shape, transform: 'none', opacity: 1 }], {
				duration: MORPH_MS,
				easing: 'cubic-bezier(0.3, 0, 0.1, 1)',
			})
			.finished.then(() => pop.classList.remove('is-morphing'), () => pop.classList.remove('is-morphing'));
		body.animate([{ opacity: 0 }, { opacity: 0, offset: 0.45 }, { opacity: 1 }], { duration: MORPH_MS });
		resume.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' }).finished.then((a) => {
			resume.hidden = true;
			a.cancel();
		});
	};
	const sayWhere = () => {
		const coarse = matchMedia('(pointer: coarse)').matches;
		say.textContent = state.fresh ? `${coarse ? 'Tap' : 'Click'} to start` : `Continue: ${stops[state.index].chapter.title}`;
		resume.setAttribute('aria-label', state.fresh ? 'Start the tour' : `Continue the tour at ${where(stops[state.index])}`);
	};
	const close = () => {
		state.open = false;
		G.frames.requestPaint();
		sayWhere();
		resume.getAnimations().forEach((a) => a.cancel());
		resume.hidden = false;
		pop.inert = true;
		if (still() || !pop.classList.contains('is-open')) {
			pop.classList.remove('is-open');
			return;
		}
		const from = pop.getBoundingClientRect();
		const to = resume.getBoundingClientRect();
		const shape = { transformOrigin: '0 0' };
		pop.classList.add('is-morphing');
		resume.animate([{ opacity: 0, transform: 'scale(0.6)' }, { opacity: 0, transform: 'scale(0.6)', offset: 0.55 }, { opacity: 1, transform: 'scale(1)' }], {
			duration: MORPH_MS * 1.3,
			easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.2)',
		});
		body.animate([{ opacity: 1 }, { opacity: 0, offset: 0.35 }, { opacity: 0 }], { duration: MORPH_MS });
		const morph = pop.animate(
			[{ ...shape, transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.6 }, { ...shape, transform: between(to, from, scale), opacity: 0 }],
			{ duration: MORPH_MS, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', fill: 'forwards' },
		);
		const done = () => {
			if (state.open) return;
			pop.classList.remove('is-open');
			getComputedStyle(pop).visibility;
			pop.classList.remove('is-morphing');
			morph.cancel();
		};
		morph.finished.then(done, done);
	};
	const step = (by: number) => {
		const i = state.index + by;
		if (i >= 0 && i < stops.length) show(i, 'glide');
	};

	pop.addEventListener(
		'click',
		(e) => {
			const t = e.target as Element;
			if (t.closest('[data-tour-prev]')) step(-1);
			else if (t.closest('[data-tour-next]')) step(1);
			else if (t.closest('.milk-stop-close')) close();
		},
		{ signal },
	);
	resume.addEventListener('click', () => show(state.index, 'glide'), { signal });
	document.addEventListener(
		'click',
		(e) => {
			const t = e.target as Element;
			if (!state.open || justShown || !G.figure.contains(t)) return;
			if (t.closest('.milk-stop, .milk-stop-resume, .milk-story, .milk-search')) return;
			close();
		},
		{ signal },
	);
	document.addEventListener(
		'keydown',
		(e) => {
			if (e.metaKey || e.ctrlKey || e.altKey) return;
			if ((e.target as Element | null)?.closest?.('input, textarea, select')) return;
			if (e.key === 'ArrowRight') step(1);
			else if (e.key === 'ArrowLeft') step(-1);
			else return;
			e.preventDefault();
		},
		{ signal },
	);

	return {
		opensAt: (n) => {
			const here = stops[state.index];
			const at = [state.index, ...stops.map((_, i) => i).filter((i) => stops[i].chapter === here.chapter), ...stops.keys()].find(
				(i) => nodeOf(stops[i]) === n,
			);
			if (at === undefined) return false;
			show(at, 'glide');
			return true;
		},
		follow: place,
		glowing: () => (state.open ? nodeOf(stops[state.index]) : null),
		anchor: () => (state.open ? stops[state.index].at : null),
		start: (move) => (state.open ? show(state.index, move ? 'jump' : 'stay') : close()),
	};
};
