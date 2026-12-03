import { pixelRatio } from '../../../../../lib/canvas';
import { HEIGHT, FOOT, WALL, RADIUS, FINE, FINEST, ROOM, area, WIDEST, halfWidth, FILLED } from './shape';
import { glassDrawing } from './glass';
import { liquidDrawing } from './liquid';
import { settling } from './settling';
import type { Part, Pour } from './state';

let made = 0;

export function initPour(root: HTMLElement, signal: AbortSignal) {
	const glass = root.querySelector<HTMLCanvasElement>('canvas.pour-glass')!;
	const caption = root.querySelector<HTMLElement>('.milk-pour-label')!;
	const gctx = glass.getContext('2d')!;
	const layersCanvas = root.querySelector<HTMLCanvasElement>('canvas.pour-layers')!;
	const layersCtx = layersCanvas.getContext('2d')!;
	const parts: Part[] = JSON.parse(root.dataset.parts!);
	const authored: string[] = JSON.parse(root.dataset.contents!);
	const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const host = root.closest<HTMLElement>('[data-viz-phase]') ?? root.closest<HTMLElement>('[data-viz-stage]');
	const gate = root.closest<HTMLElement>('[data-viz-phase]');

	const colours = () => parts.map((p) => getComputedStyle(root).getPropertyValue(`--${p.id}`).trim() || '#ccc');
	const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
	const rgba = (css: string) => {
		probe.clearRect(0, 0, 1, 1);
		probe.fillStyle = '#0000';
		probe.fillStyle = css;
		probe.fillRect(0, 0, 1, 1);
		return [...probe.getImageData(0, 0, 1, 1).data].map((v) => v / 255);
	};

	const keys = [...root.querySelectorAll<HTMLElement>('.milk-legend li')];
	const showKey = () => keys.forEach((li) => li.classList.toggle('is-in', state.wanted.has(li.dataset.part!)));
	const flip = !!root.parentElement?.matches('[data-pour-pair]');
	const TOP_CLEAR = flip ? 4 : 44;
	const PAD = 6;
	const SWATCH = 14;
	const fits = (li: HTMLElement, thick: number, wide: number) => thick >= li.offsetHeight + 2 * PAD && wide >= li.offsetWidth - (li.classList.contains('is-inside') ? 0 : SWATCH) + PAD;
	let placedFor = -1;
	const placeKey = () => {
		if (state.layers.length === placedFor) return;
		placedFor = state.layers.length;
		let below = 0;
		const all = state.layers.map((l) => {
			const mid = (below + l.level) / 2;
			const thick = (l.level - below) * state.scale;
			below = l.level;
			const li = keys.find((li) => li.dataset.part === parts[l.part].id)!;
			return { li, y: state.sy(mid), within: fits(li, thick, 2 * halfWidth(mid) * state.scale) };
		});
		const insides = all.filter((s) => s.within);
		const spots = all.filter((s) => !s.within);
		spots.sort((a, z) => a.y - z.y);
		const gap = keys[0]?.offsetHeight || 14;
		const groups = spots.map((s) => ({ items: [s], want: s.y }));
		const topOf = (g: { items: unknown[]; want: number }) => g.want - ((g.items.length - 1) * gap) / 2;
		for (let merged = true; merged; ) {
			merged = false;
			for (let i = 1; i < groups.length; i++) {
				const a = groups[i - 1];
				const b = groups[i];
				if (topOf(a) + a.items.length * gap > topOf(b)) {
					const items = [...a.items, ...b.items];
					groups.splice(i - 1, 2, { items, want: items.reduce((s, t) => s + t.y, 0) / items.length });
					merged = true;
					break;
				}
			}
		}
		let floor = TOP_CLEAR + gap / 2;
		for (const g of groups) {
			const top = Math.max(floor, topOf(g));
			g.items.forEach((s, k) => (s.y = top + k * gap));
			floor = top + g.items.length * gap;
		}
		for (const li of keys) {
			const spot = spots.find((s) => s.li === li);
			const inside = insides.find((s) => s.li === li);
			const within = !!inside;
			li.classList.toggle('is-placed', !!spot || within);
			li.classList.toggle('is-inside', within);
			if (within) {
				const [r, g, b] = state.rgba(state.colour[parts.findIndex((p) => p.id === li.dataset.part)]);
				li.classList.toggle('on-light', 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.45);
				li.style.left = `${state.ox}px`;
				li.style.top = `${inside!.y}px`;
				continue;
			}
			if (!spot) continue;
			const at = (state.oy - spot.y) / state.scale;
			const reach = (gap / 2) / state.scale;
			const edge = Math.max(...[at - reach, at, at + reach].map((y) => halfWidth(Math.min(HEIGHT, Math.max(0, y)))));
			li.style.left = flip
				? `${Math.min(state.w - li.offsetWidth - 2, state.sx(edge + WALL) + 8)}px`
				: `${Math.max(li.offsetWidth + 2, state.sx(-(edge + WALL)) - 8)}px`;
			li.style.top = `${spot.y}px`;
		}
	};

	const total = parts.reduce((s, p) => s + p.share, 0);
	const liquids = parts.map((p, i) => {
		const radius = i === 0 || p.share / total >= 0.1 ? RADIUS : p.id === 'minerals' ? FINEST : FINE;
		const canvas = root.querySelector<HTMLCanvasElement>(`canvas[data-liquid="${p.id}"]`)!;
		const filter = root.querySelector<SVGFilterElement>(`filter[data-liquid="${p.id}"]`)!;
		filter.id = `milk-pour-goo-${++made}`;
		canvas.style.filter = `url(#${filter.id})`;
		return {
			radius,
			canvas,
			ctx: canvas.getContext('2d')!,
			blur: filter.querySelector('feGaussianBlur')!,
			quota: Math.max(8, Math.round((area * p.share) / total / (ROOM * radius ** 2))),
		};
	});

	const state: Pour = {
		root,
		parts,
		liquids,
		wanted: new Set(authored),
		colour: colours(),
		rgba,
		layers: [],
		pouring: null,
		turned: false,
		w: 0,
		h: 0,
		dpr: 1,
		scale: 1,
		ox: 0,
		oy: 0,
		sx: (x: number) => state.ox + x * state.scale,
		sy: (y: number) => state.oy - y * state.scale,
	};
	const { sy } = state;
	showKey();

	const glasses = host ? [...host.querySelectorAll<HTMLElement>('[data-milk-pour]')] : [];
	const before = root.dataset.after !== undefined ? glasses[glasses.indexOf(root) - 1] : undefined;
	const { traceGlass, drawGlass } = glassDrawing(state, gctx);
	const { drawLayers, draw } = liquidDrawing(state, layersCtx, traceGlass);
	const { tick, empty } = settling(state, before, drawLayers);

	const resize = () => {
		let { w, h, dpr, scale, ox, oy } = state;
		dpr = pixelRatio();
		const r = glass.getBoundingClientRect();
		if (!r.width || !r.height) return;
		w = r.width;
		h = r.height;
		for (const c of [glass, layersCanvas, ...liquids.map((l) => l.canvas)]) {
			c.width = Math.max(1, Math.round(w * dpr));
			c.height = Math.max(1, Math.round(h * dpr));
		}
		const room = caption.offsetHeight + 12;
		const tall = h;
		const half = WIDEST + WALL;
		const heightScale = (tall - room - 6) / (FOOT + HEIGHT + 0.06);
		const inGlass = parts.filter((p) => state.wanted.has(p.id));
		const poured = inGlass.reduce((s, p) => s + p.share, 0) || 1;
		const gutterAt = (s: number) =>
			Math.max(0, ...inGlass.filter((p) => !fits(keys.find((li) => li.dataset.part === p.id)!, (p.share / poured) * FILLED * s, 2 * WIDEST * s * 0.8)).map((p) => keys.find((li) => li.dataset.part === p.id)!.offsetWidth + (keys.find((li) => li.dataset.part === p.id)!.classList.contains('is-inside') ? SWATCH : 0)));
		const tuck = WIDEST - halfWidth(FILLED * (flip ? 0.95 : 0.85));
		const leftRoom = (s: number) => {
			const wide = gutterAt(s);
			return wide ? Math.max(0, wide + (flip ? 2 : 10) - tuck * s) : 0;
		};
		let gutter = leftRoom(Math.min(heightScale, (w - 8) / (2 * half)));
		scale = Math.min(heightScale, (w - gutter - 8) / (2 * half));
		gutter = leftRoom(scale);
		scale = Math.min(heightScale, (w - gutter - 8) / (2 * half));
		ox = (w - gutter - 2 * half * scale) / 2 + (flip ? 0 : gutter) + half * scale;
		oy = tall - room - FOOT * scale;
		if (matchMedia('(min-width: 1100px)').matches && !root.closest('[data-tour-stop]')) {
			scale = Math.min(scale, (tall * 0.3) / (HEIGHT + FOOT));
			ox = w / 2;
			oy = tall / 2 + ((HEIGHT - FOOT) / 2) * scale;
		}
		Object.assign(state, { w, h, dpr, scale, ox, oy });
		caption.style.left = `${ox}px`;
		caption.style.top = `${sy(-FOOT) + 10}px`;
		for (const l of liquids) l.blur.setAttribute('stdDeviation', String(Math.max(0.8, l.radius * scale * 1.1)));
		drawGlass();
		drawLayers();
		placedFor = -1;
		placeKey();
	};
	const sizing = new ResizeObserver(resize);
	sizing.observe(glass);
	signal.addEventListener('abort', () => sizing.disconnect(), { once: true });
	resize();

	const settle = () => {
		for (let i = 0; i < 3600 && (state.pouring || parts.some((p, k) => state.wanted.has(p.id) && !state.layers.some((l) => l.part === k))); i++)
			tick(1 / 60);
		for (const l of state.layers) l.shown = 1;
		draw();
		placeKey();
	};
	const set = (contents: string[]) => {
		state.wanted = new Set(contents);
		showKey();
		empty();
		if (reduceMotion) settle();
	};
	host?.addEventListener('viz:props', (e) => {
		const p = (e as CustomEvent).detail ?? {};
		caption.textContent = typeof p.label === 'string' ? p.label : caption.dataset.label!;
		const contents: string[] = Array.isArray(p.contents) ? p.contents : authored;
		if (contents.length !== state.wanted.size || contents.some((id) => !state.wanted.has(id))) set(contents);
	});
	root.addEventListener('pour:again', () => set([...state.wanted]), { signal });
	host?.addEventListener('viz:enter', () => {
		state.colour = colours();
		drawGlass();
		drawLayers();
		last = 0;
	});

	const STEP = 1 / 60;
	const PACE = 2.5;
	let last = 0;
	let behind = 0;
	const frame = (now: number) => {
		if (signal.aborted) return;
		requestAnimationFrame(frame);
		if (reduceMotion) return;
		if (gate && gate.dataset.vizActive === 'false') return;
		if (!state.w || !state.h) return;
		behind += last ? Math.min(0.1, (now - last) / 1000) * PACE : STEP;
		last = now;
		for (; behind >= STEP; behind -= STEP) tick(STEP);
		draw();
		placeKey();
	};
	if (reduceMotion) settle();
	requestAnimationFrame(frame);
}
