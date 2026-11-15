import type { Page, Series } from '../site';
import { article, bannerLines, chapterLabel, frontPage, intro, smallwebPages, smallwebSeries, ymd } from './common';
import { toGemtext } from './text';

export const geminiPath = (page: Page) => `${page.href.replace(/\/$/, '')}.gmi`;

export const seriesIndex = (series: Series) => `${series.href}index.gmi`;

export const geminiPages = () => smallwebPages('gemini');
export const geminiSeries = () => smallwebSeries('gemini');

const link = (url: string, label: string) => `=> ${url} ${label}`;

export async function renderPage(page: Page) {
	return toGemtext(await article(page, 'gemini', (to) => ('page' in to ? geminiPath(to.page) : to.series.href)));
}

export async function capsuleIndex() {
	const entries = (await frontPage('gemini')).map((e) =>
		link('page' in e ? geminiPath(e.page) : e.series.href, `${ymd(e.at)} ${e.title}${'series' in e ? ' (series)' : ''}`),
	);
	const introLines = intro.flatMap((b) =>
		'text' in b ? ['', b.text] : ['', ...b.links.map((l) => link(l.url, l.label))],
	);
	return ['', '```T3.AT', ...bannerLines, '```', ...introLines, '', '## Posts', '', ...entries, ''].join('\n');
}

export function seriesPage(series: Series, chapters: Page[]) {
	const lines = [`# ${series.data.title}`];
	if (series.data.blurb) lines.push('', series.data.blurb);
	lines.push('');
	let book: Page['book'];
	for (const p of chapters) {
		if (p.book && p.book !== book) {
			book = p.book;
			lines.push('', `## ${p.book.title}`, '');
		}
		lines.push(link(geminiPath(p), chapterLabel(p)));
	}
	return [...lines, ''].join('\n');
}
