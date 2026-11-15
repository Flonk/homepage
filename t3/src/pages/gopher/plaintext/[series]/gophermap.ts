import type { APIContext } from 'astro';
import { gopherSeries, seriesMap } from '../../../../smallweb/gopher';
import type { Page, Series } from '../../../../site';

export async function getStaticPaths() {
	return (await gopherSeries()).map(({ series, chapters }) => ({
		params: { series: series.slug },
		props: { series, chapters },
	}));
}

export function GET({ props }: APIContext<{ series: Series; chapters: Page[] }>) {
	return new Response(seriesMap(props.series, props.chapters, 'txt'), {
		headers: { 'Content-Type': 'text/plain; charset=utf-8' },
	});
}
