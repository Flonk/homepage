import type { APIContext } from 'astro';
import { geminiPages, geminiPath, geminiSeries, renderPage, seriesIndex, seriesPage } from '../../smallweb/gemini';
import type { Page, Series } from '../../site';

type Props = { page: Page } | { series: Series; chapters: Page[] };

export async function getStaticPaths() {
	return [
		...(await geminiPages()).map((page) => ({ params: { path: geminiPath(page).slice(1) }, props: { page } })),
		...(await geminiSeries()).map(({ series, chapters }) => ({
			params: { path: seriesIndex(series).slice(1) },
			props: { series, chapters },
		})),
	];
}

export async function GET({ props }: APIContext<Props>) {
	const body = 'page' in props ? await renderPage(props.page) : seriesPage(props.series, props.chapters);
	return new Response(body, { headers: { 'Content-Type': 'text/gemini; charset=utf-8' } });
}
