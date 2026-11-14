export function eachPage(setup: (signal: AbortSignal) => void): void {
	let page: Element | null = null;
	const run = () => {
		if (page === document.body) return;
		page = document.body;
		const leaving = new AbortController();
		document.addEventListener('astro:before-swap', () => leaving.abort(), { once: true });
		setup(leaving.signal);
	};
	document.addEventListener('astro:after-swap', run);
	document.addEventListener('astro:page-load', run);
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
