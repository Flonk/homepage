const SLACK = 1;
const SVG = 'http://www.w3.org/2000/svg';

export type Fit = 'ultrawide' | 'ultratall';

export const remOf = (doc: Document) => parseFloat(getComputedStyle(doc.documentElement).fontSize);

export const ultraBySize = (w: number, h: number, rem: number): Fit | null => {
	if (w / h <= 1 / 3) return 'ultratall';
	if (w / h >= 1.5 && h < 15 * rem) return 'ultrawide';
	return null;
};

export const contentOf = (el: HTMLElement) => {
	const cs = el.ownerDocument.defaultView!.getComputedStyle(el);
	return {
		w: el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight),
		h: el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom),
	};
};

export const tierOf = (stage: HTMLElement) => {
	const { w, h } = contentOf(stage);
	const rem = remOf(stage.ownerDocument);
	const fit = stage.style.getPropertyValue('--fit');
	const base = (w <= 30 * rem ? 'compact' : 'regular') + (w / h < 1 ? ' tall' : '');
	const name = ultraBySize(w, h, rem) ?? (fit || base);
	return { name, base, fallback: !!fit && !ultraBySize(w, h, rem), w: Math.round(w), h: Math.round(h) };
};

export const spills = (stage: HTMLElement) => {
	const box = stage.getBoundingClientRect();
	const top = box.top - SLACK;
	const bottom = box.bottom + SLACK;
	const left = box.left - SLACK;
	const right = box.right + SLACK;
	const view = stage.ownerDocument.defaultView!;
	const active = stage.querySelector<HTMLElement>('[data-viz-phase][data-viz-active="true"]');
	const roots = active
		? [active]
		: [...stage.children].filter((c) => c.namespaceURI !== SVG && !c.hasAttribute('data-viz-phase') && !c.hasAttribute('data-viz-overlay'));
	let down = false;
	let across = false;
	const walk = (el: Element) => {
		for (const child of el.children) {
			if (!child.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || child.hasAttribute('data-viz-bleed')) continue;
			const r = child.getBoundingClientRect();
			const backdrop = (r.left <= left && r.right >= right) || (r.top <= top && r.bottom >= bottom);
			if ((r.width || r.height) && !backdrop) {
				if (r.bottom > bottom || r.top < top) down = true;
				if (r.right > right || r.left < left) across = true;
			}
			const style = view.getComputedStyle(child);
			if (style.overflowX === 'visible' && style.overflowY === 'visible' && child.namespaceURI !== SVG) walk(child);
		}
	};
	roots.forEach(walk);
	return { down, across };
};

export const verdictOf = (stage: HTMLElement) => {
	const fit = stage.style.getPropertyValue('--fit');
	const { down, across } = spills(stage);
	const still = down || across;
	const { w, h } = contentOf(stage);
	const ultra = ultraBySize(w, h, remOf(stage.ownerDocument));
	if (fit) return `did not fit, fell back to ${fit}${still ? ' and still spills' : ''}`;
	if (still) return `spills its box${ultra ? '' : ' (no fallback)'}`;
	return '';
};

export const fitOf = (stage: HTMLElement): Fit | null => {
	const { w, h } = contentOf(stage);
	if (w <= 0 || h <= 0 || ultraBySize(w, h, remOf(stage.ownerDocument))) return null;
	const { down, across } = spills(stage);
	if (!down && !across) return null;
	return (down && across ? w >= h : down) ? 'ultrawide' : 'ultratall';
};
