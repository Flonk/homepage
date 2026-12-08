type Setup = { setup: (signal: AbortSignal) => void; first: boolean; ran: Element | null };
const setups: Setup[] = [];
let current: Element | null = null;
let leaving = new AbortController();
const runSetups = () => {
	if (current !== document.body) {
		current = document.body;
		leaving = new AbortController();
		const left = leaving;
		document.addEventListener('astro:before-swap', () => left.abort(), { once: true });
	}
	for (const first of [true, false])
		for (const s of setups)
			if (s.first === first && s.ran !== document.body) {
				s.ran = document.body;
				try {
					s.setup(leaving.signal);
				} catch (error) {
					reportError(error);
				}
			}
};
document.addEventListener('astro:after-swap', runSetups);
document.addEventListener('astro:page-load', runSetups);

export function eachPage(setup: (signal: AbortSignal) => void, { first = false } = {}): void {
	setups.push({ setup, first, ran: null });
}

document.addEventListener('astro:before-preparation', (e) => {
	const load = e.loader;
	e.loader = async () => {
		await load();
		const ran = new Set([...document.scripts].map((script) => script.src));
		const scripts = [...e.newDocument.body.querySelectorAll('script[type="module"][src]')]
			.map((script) => new URL(script.getAttribute('src')!, e.to).href)
			.filter((src) => !ran.has(src));
		for (const src of scripts) {
			const link = document.createElement('link');
			link.rel = 'modulepreload';
			link.href = src;
			document.head.append(link);
		}
		for (const src of scripts) await import( src).catch(() => {});
	};
});

export function keepOnRoot(...names: string[]): void {
	document.addEventListener('astro:before-swap', (e) => {
		const style = document.documentElement.style;
		const kept = names
			.map((name) => [name, style.getPropertyValue(name)] as const)
			.filter(([, value]) => value);
		const swap = e.swap;
		e.swap = () => {
			swap();
			for (const [name, value] of kept) style.setProperty(name, value);
		};
	});
}

export function releaseOnLeave(gl: WebGLRenderingContext | WebGL2RenderingContext, signal: AbortSignal): void {
	signal.addEventListener('abort', () => gl.getExtension('WEBGL_lose_context')?.loseContext(), {
		once: true,
	});
}
