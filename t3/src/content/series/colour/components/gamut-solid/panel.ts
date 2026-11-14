import { SPACE_INK, SPACE_LABEL, maxChroma, oklchCss, type Space } from '../../../../../lib/gamut';
import { setText } from '../../../../../lib/text';

type TrackEl = HTMLElement & {
	track: {
		set(i: number, v: number): void;
		backdrop(css: string): void;
		edge(css: string): void;
		marks(m: { at: number; colour?: string; strong?: boolean }[]): void;
	};
};

export type Colour = { L: number; C: number; H: number };

const LIFT = 0.2;
const NARROW_FIRST: Space[] = ['srgb', 'p3', 'rec2020'];
const narrower = (a: Space, b: Space) => NARROW_FIRST[Math.min(NARROW_FIRST.indexOf(a), NARROW_FIRST.indexOf(b))];

const RAMPS: { stops: number; at: (c: Colour) => (t: number) => [number, number, number] }[] = [
	{ stops: 12, at: ({ C, H }) => (t) => [t, C, H] },
	{ stops: 12, at: ({ L, H }) => (t) => [L, t * 0.4, H] },
	{ stops: 24, at: ({ L, C }) => (t) => [L, C, t * 360] },
];

function cuspInk(display: Space) {
	let hue = NaN;
	let css = '';
	return (h: number) => {
		if (Math.abs(h - hue) < 0.5) return css;
		hue = h;
		let bestL = 0.5;
		let bestC = -1;
		const tryL = (l: number) => {
			const c = maxChroma('srgb', l, h);
			if (c > bestC) {
				bestC = c;
				bestL = l;
			}
		};
		for (let l = 0.05; l < 1; l += 0.05) tryL(l);
		for (let step = 0.025; step > 0.004; step /= 2) {
			const from = bestL;
			tryL(from - step);
			tryL(from + step);
		}
		css = oklchCss('srgb', display, bestL, bestC, h);
		return css;
	};
}

export function createPanel(root: HTMLElement, display: Space, gamuts: Space[]) {
	const nested = gamuts.length > 1;
	const bars = Array.from(root.querySelectorAll<TrackEl>('.bar [data-viz-track]'));
	const readout = root.querySelector<HTMLElement>('[data-oklch]');
	const outside = root.querySelector<HTMLElement>('[data-outside]');
	const legendMark = root.querySelector<HTMLElement>('[data-legend-mark]');
	const cusp = cuspInk(display);

	const clipTo = (filled: Space): Space => (nested ? narrower(filled, display) : 'srgb');

	const stopCss = (space: Space, l: number, c: number, h: number, lift = 0) => {
		const lifted = l + lift * (1 - l);
		return oklchCss(space, display, lifted, Math.min(c, maxChroma(space, lifted, h)), h);
	};

	const ramp = (space: Space, stops: number, at: (t: number) => [number, number, number], lift = 0) =>
		Array.from({ length: stops + 1 }, (_, i) => stopCss(space, ...at(i / stops), lift)).join(', ');

	return {
		bars,
		paint({ L, C, H }: Colour, filled: Space) {
			const clip = clipTo(filled);
			root.style.setProperty('--swatch-a', oklchCss(clip, display, L, Math.min(C, maxChroma(clip, L, H)), H));
			root.style.setProperty('--readout-ink', L > 0.6 ? '#12100c' : '#f6f1e6');
			if (readout) setText(readout, `oklch(${L.toFixed(2)} ${C.toFixed(2)} ${H.toFixed(0)})`);
			const limit = maxChroma(filled, L, H);
			const within = C <= limit + 1e-4;
			if (outside) {
				if (outside.hidden !== within) outside.hidden = within;
				if (!within) setText(outside, `outside ${SPACE_LABEL[filled]}`);
			}
			const ink = nested ? SPACE_INK[filled] : cusp(H);
			bars[1]?.track.marks([{ at: limit, colour: ink }]);
			legendMark?.style.setProperty('--legend-ink', ink);
		},
		paintRamps(colour: Colour, filled: Space) {
			const clip = clipTo(filled);
			RAMPS.forEach((r, i) => {
				const at = r.at(colour);
				bars[i]?.track.backdrop(`linear-gradient(to top, ${ramp(clip, r.stops, at)})`);
				bars[i]?.track.edge(`linear-gradient(to top, ${ramp(clip, r.stops, at, LIFT)})`);
			});
		},
	};
}
