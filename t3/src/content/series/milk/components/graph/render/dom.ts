export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) => {
	const e = document.createElement(tag);
	if (cls) e.className = cls;
	if (text !== undefined) e.textContent = text;
	return e;
};
export const out = (text: string, href: string) => {
	const a = el('a', '', text);
	a.href = href;
	a.target = '_blank';
	a.rel = 'noopener';
	return a;
};
export const commas = <T,>(items: T[]) => items.flatMap((x, i) => (i ? [', ', x] : [x]));
