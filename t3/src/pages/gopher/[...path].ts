import type { APIContext } from 'astro';
import { type Format, gopherPages, renderPage, selector } from '../../smallweb/gopher';
import type { Page } from '../../site';

export async function getStaticPaths() {
	const pages = await gopherPages();
	return (['txt', 'md'] as const).flatMap((format) =>
		pages.map((page) => ({
			params: { path: selector(page, format).slice(1) },
			props: { page, format },
		})),
	);
}

export async function GET({ props }: APIContext<{ page: Page; format: Format }>) {
	const type = props.format === 'md' ? 'text/markdown' : 'text/plain';
	return new Response(await renderPage(props.page, props.format), {
		headers: { 'Content-Type': `${type}; charset=utf-8` },
	});
}
