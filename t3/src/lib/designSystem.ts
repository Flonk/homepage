import { eachPage } from './page';
import { verdictOf, tierOf } from './vizFit';

type Slide = {
	link: HTMLAnchorElement;
	chapter: HTMLElement;
	href: string;
	n: number;
	go: string;
	title: string;
};

eachPage((signal) => {
	const tree = document.querySelector<HTMLElement>('nav.tree[data-only]');
	if (!tree || !document.querySelector('.ds-slide')) return;
	const slides: Slide[] = [...tree.querySelectorAll<HTMLAnchorElement>('[data-slides] a')].map((link) => {
		const chapter = link.closest('[data-slides]')!.parentElement as HTMLElement;
		const row = chapter.querySelector<HTMLAnchorElement>(':scope > a')!;
		const part = row.querySelector('.part')?.textContent?.replace('#', '').trim() ?? '';
		const n = Number(link.parentElement!.dataset.slide) + 1;
		return {
			link,
			chapter,
			href: row.getAttribute('href')!,
			n,
			go: part ? `${part}.${n}` : String(n),
			title: link.querySelector('.title')?.textContent?.trim() ?? '',
		};
	});
	const slide = document.querySelector<HTMLElement>('.ds-slide')!;
	const frames = [...document.querySelectorAll<HTMLAnchorElement>('[data-frame]')];
	const heading = document.querySelector<HTMLElement>('[data-heading]')!;
	const foldBox = document.querySelector<HTMLInputElement>('[data-fold]')!;
	const playBox = document.querySelector<HTMLInputElement>('[data-play]')!;
	const playArea = document.querySelector<HTMLElement>('[data-play-area]')!;
	const playFrame = document.querySelector<HTMLElement>('[data-play-box]')!;
	const playRead = document.querySelector<HTMLElement>('[data-play-read]')!;
	const GAP = 20;
	const MAX_H = 560;
	const PREFER = ['regular', 'compact', 'regular tall', 'compact tall'];
	const PROPS = [
		'display',
		'position',
		'grid-template-areas',
		'flex-direction',
		'grid-row-start',
		'grid-column-start',
		'order',
		'rotate',
	];
	let at = -1;
	let round = 0;
	let prints: (string | null)[] = [];

	const layout = () => {
		const room = slide.clientWidth;
		document.querySelectorAll<HTMLElement>('[data-group]').forEach((group) => {
			const cells = [...group.querySelectorAll<HTMLAnchorElement>('.ds-cell:not([hidden]) [data-frame]')];
			const total = cells.reduce((sum, c) => sum + Number(c.dataset.w), 0) + GAP * (cells.length - 1);
			const tallest = Math.max(...cells.map((c) => Number(c.dataset.h)));
			for (const cell of cells) {
				const w = Number(cell.dataset.w);
				const h = Number(cell.dataset.h);
				const scale = Math.min(1, room / total, MAX_H / tallest);
				cell.style.width = `${Math.round(w * scale)}px`;
				cell.style.height = `${Math.round(h * scale)}px`;
				cell.dataset.scale = String(scale);
				const zoom = cell.parentElement!.querySelector<HTMLElement>('[data-zoom]')!;
				zoom.textContent = scale < 1 ? ` · ${Math.round(scale * 100)}%` : '';
				const f = cell.querySelector('iframe');
				if (f) f.style.transform = `scale(${scale})`;
			}
		});
	};
	const sizing = new ResizeObserver(layout);
	sizing.observe(slide);
	signal.addEventListener('abort', () => sizing.disconnect(), { once: true });

	const fingerprint = (f: HTMLIFrameElement | null) => {
		const doc = f?.contentDocument;
		const viz = doc?.querySelector('.deck-viz');
		if (!doc || !viz) return null;
		const view = doc.defaultView!;
		return [...viz.querySelectorAll('*')]
			.filter((el) => !(el instanceof view.SVGElement) || el instanceof view.SVGSVGElement)
			.filter((el) => el.checkVisibility({ visibilityProperty: true }))
			.map((el) => {
				const cs = view.getComputedStyle(el);
				return `${el.tagName}.${el.getAttribute('class') ?? ''} ${PROPS.map((p) => cs.getPropertyValue(p)).join('|')}`;
			})
			.join('\n');
	};
	const unfold = () => {
		document.querySelectorAll<HTMLElement>('.ds-cell').forEach((c) => (c.hidden = false));
		document.querySelectorAll<HTMLElement>('[data-also]').forEach((a) => (a.textContent = ''));
	};
	const clearSpills = () => document.querySelectorAll<HTMLElement>('[data-spill]').forEach((a) => (a.textContent = ''));
	const spillOf = (f: HTMLIFrameElement | null) => {
		const stage = f?.contentDocument?.querySelector<HTMLElement>('[data-viz-stage]');
		return stage ? verdictOf(stage) : '';
	};
	const markSpills = () =>
		frames.forEach((frame) => {
			cellOf(frame).querySelector<HTMLElement>('[data-spill]')!.textContent = spillOf(frame.querySelector('iframe'));
		});
	const cellOf = (f: HTMLAnchorElement) => f.closest<HTMLElement>('.ds-cell')!;
	const fold = () => {
		unfold();
		if (foldBox.checked && prints.length) {
			const groups = new Map<string, HTMLAnchorElement[]>();
			frames.forEach((frame, i) => {
				const key = prints[i];
				const cell = cellOf(frame);
				if (!key || cell.dataset.edge || cell.dataset.tier!.startsWith('ultra')) return;
				groups.set(key, [...(groups.get(key) ?? []), frame]);
			});
			for (const same of groups.values()) {
				if (same.length < 2) continue;
				const rank = (f: HTMLAnchorElement) => PREFER.indexOf(cellOf(f).dataset.tier!);
				const keep = same.reduce((a, b) => (rank(b) < rank(a) ? b : a));
				for (const f of same) if (f !== keep) cellOf(f).hidden = true;
				const names = same.filter((f) => f !== keep).map((f) => cellOf(f).dataset.name);
				cellOf(keep).querySelector('[data-also]')!.textContent = `same layout: ${names.join(', ')}`;
			}
		}
		layout();
	};

	const urlOf = (s: Slide) => `${s.href}?frame#${s.n}`;
	const loadPlay = () => {
		const f = document.createElement('iframe');
		f.src = urlOf(slides[at]);
		playFrame.replaceChildren(f);
	};
	const vizpoint = () => {
		const doc = playFrame.querySelector('iframe')?.contentDocument;
		const stage = doc?.querySelector<HTMLElement>('[data-viz-stage]');
		if (!doc || !stage) return '';
		const t = tierOf(stage);
		const why = t.fallback ? ` (content did not fit ${t.base})` : '';
		return `<b>${t.name}</b>${why} · viz ${t.w}×${t.h} inside · ratio ${(t.w / t.h).toFixed(2)}`;
	};
	const ticker = setInterval(() => {
		if (playBox.checked) playRead.innerHTML = vizpoint();
	}, 250);
	signal.addEventListener('abort', () => clearInterval(ticker), { once: true });

	const show = (i: number) => {
		if (i < 0 || i >= slides.length) return;
		at = i;
		const mine = ++round;
		prints = [];
		unfold();
		clearSpills();
		layout();
		const s = slides[i];
		const url = urlOf(s);
		const loads: Promise<void>[] = [];
		if (playBox.checked) loadPlay();
		for (const frame of playBox.checked ? [] : frames) {
			const f = document.createElement('iframe');
			f.src = url;
			f.width = frame.dataset.w!;
			f.height = frame.dataset.h!;
			f.tabIndex = -1;
			f.setAttribute('aria-hidden', 'true');
			f.style.transform = `scale(${frame.dataset.scale ?? 1})`;
			loads.push(new Promise((done) => f.addEventListener('load', () => done(), { once: true })));
			frame.href = url;
			frame.replaceChildren(f);
		}
		if (loads.length)
			Promise.all(loads)
				.then(() => new Promise((done) => setTimeout(done, 2500)))
				.then(() => {
					if (mine !== round || playBox.checked) return;
					prints = frames.map((frame) => fingerprint(frame.querySelector('iframe')));
					markSpills();
					fold();
				});
		heading.textContent = `${s.go} ${s.title}`;
		tree.querySelectorAll('li[aria-current]').forEach((li) => li.removeAttribute('aria-current'));
		s.chapter.setAttribute('aria-current', 'page');
		s.chapter.removeAttribute('data-folded');
		s.link.parentElement!.setAttribute('aria-current', 'step');
		s.link.scrollIntoView({ block: 'nearest' });
		history.replaceState(null, '', `#${s.go}`);
	};

	const setPlay = () => {
		playArea.hidden = !playBox.checked;
		slide.classList.toggle('is-playing', playBox.checked);
		localStorage.setItem('ds-play', playBox.checked ? '1' : '');
		if (at < 0) return;
		if (playBox.checked) {
			loadPlay();
			frames.forEach((frame) => frame.replaceChildren());
		} else {
			playFrame.replaceChildren();
			show(at);
		}
	};

	document.addEventListener(
		'click',
		(e) => {
			const a = (e.target as Element).closest?.<HTMLAnchorElement>('nav.tree[data-only] a');
			if (!a) return;
			e.preventDefault();
			e.stopPropagation();
			const hit = slides.findIndex((s) => s.link === a);
			if (hit >= 0) return show(hit);
			const first = slides.findIndex((s) => s.chapter === a.parentElement);
			if (first >= 0) show(first);
		},
		true,
	);
	document.addEventListener(
		'keydown',
		(e) => {
			if (e.target instanceof HTMLInputElement) return;
			if (e.key === 'ArrowDown' || e.key === 'ArrowRight') show(at + 1);
			else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') show(at - 1);
			else return;
			e.preventDefault();
		},
		{ signal },
	);
	foldBox.addEventListener('change', fold);
	playBox.checked = localStorage.getItem('ds-play') === '1';
	playBox.addEventListener('change', setPlay);

	const fromHash = () => {
		const i = Math.max(
			0,
			slides.findIndex((s) => s.go === decodeURIComponent(location.hash.slice(1))),
		);
		if (i !== at) show(i);
	};
	window.addEventListener('hashchange', fromHash, { signal });
	fromHash();
	setPlay();
});
