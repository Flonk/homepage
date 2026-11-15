import type { Page, Series } from '../site';
import { article, bannerLines, chapterLabel, frontPage, intro, smallwebPages, smallwebSeries, ymd } from './common';
import { toMarkdown, toText, WIDTH, wrap } from './text';

export type Format = 'txt' | 'md';

export const selector = (page: Page, format: Format) => `${page.href.replace(/\/$/, '')}.${format}`;

const item = (type: string, text: string, sel: string) => `${type}${text.replace(/\t/g, ' ')}\t${sel}`;

export const menuPath = { md: '/', txt: '/plaintext/' } as const;

export const seriesPath = (s: Series, format: Format) => (format === 'md' ? s.href : `/plaintext/${s.slug}/`);

export const gopherPages = () => smallwebPages('gopher');
export const gopherSeries = () => smallwebSeries('gopher');

const HOST = process.env.GOPHER_HOST ?? 'localhost';
const PORT = Number(process.env.GOPHER_PORT ?? 7070);
const gopherUrl = (type: string, sel: string) => `gopher://${HOST}${PORT === 70 ? '' : `:${PORT}`}/${type}${sel}`;

export async function renderPage(page: Page, format: Format) {
	const a = await article(page, 'gopher', (to) =>
		'page' in to ? gopherUrl('0', selector(to.page, format)) : gopherUrl('1', seriesPath(to.series, format)),
	);
	return format === 'md' ? toMarkdown(a) : toText(a);
}

const introLines = intro.flatMap((b) =>
	'text' in b
		? ['', ...wrap(b.text, WIDTH).split('\n')]
		: ['', ...b.links.map((l) => item('h', l.label, `URL:${l.url}`))],
);

export async function gophermap(format: Format) {
	const entries = (await frontPage('gopher')).map((e) =>
		'page' in e
			? item('0', `${ymd(e.at)}  ${e.title}`, selector(e.page, format))
			: item('1', `${ymd(e.at)}  ${e.title}`, seriesPath(e.series, format)),
	);
	const other =
		format === 'md'
			? item('1', 'View posts as plain text', menuPath.txt)
			: item('1', 'View posts as markdown', menuPath.md);
	const heading = format === 'md' ? 'Posts' : 'Posts (plain text)';
	return ['', ...bannerLines, ...introLines, other, '', heading, '-'.repeat(heading.length), ...entries, ''].join('\n');
}

export function seriesMap(series: Series, chapters: Page[], format: Format) {
	const lines = [series.data.title, '='.repeat(series.data.title.length)];
	if (series.data.blurb) lines.push('', ...wrap(series.data.blurb, WIDTH).split('\n'));
	lines.push('');
	let book: Page['book'];
	for (const p of chapters) {
		if (p.book && p.book !== book) {
			book = p.book;
			lines.push('', p.book.title, '-'.repeat(p.book.title.length));
		}
		lines.push(item('0', chapterLabel(p), selector(p, format)));
	}
	return [...lines, ''].join('\n');
}
