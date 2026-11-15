import { loadSite, newestFirst, type Page, type Series } from '../site';
import about from './about.txt?raw';
import banner from './banner.txt?raw';
import type { Article } from './text';

export const SITE = import.meta.env.SITE;

const shown = (p: Page) => !p.data.hidden && p.data.format !== 'deck' && !p.series?.data.hidden;

export async function smallwebPages() {
	return (await loadSite()).pages.filter(shown).sort(newestFirst);
}

export async function smallwebSeries() {
	return (await loadSite()).series
		.filter((s) => !s.data.hidden)
		.map((series) => ({ series, chapters: series.chapters.filter(shown) }))
		.filter((s) => s.chapters.length);
}

export const bannerLines = banner
	.replace(/\s+$/, '')
	.split('\n')
	.map((l) => l.trimEnd());

const LINK = /^(.*?)\s*(https?:\/\/\S+)$/;

export type IntroBlock = { text: string } | { links: { label: string; url: string }[] };

export const intro: IntroBlock[] = about
	.trim()
	.split(/\n\s*\n/)
	.filter(Boolean)
	.map((para) => {
		const lines = para.split('\n').map((l) => l.trim());
		if (!lines.every((l) => LINK.test(l))) return { text: lines.join(' ') };
		return {
			links: lines.map((l) => {
				const [, label, url] = l.match(LINK)!;
				return { label: label || url, url };
			}),
		};
	});

export const ymd = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export type Entry = { at: number; title: string } & ({ page: Page } | { series: Series });

export async function frontPage(): Promise<Entry[]> {
	const posts = (await loadSite()).posts.filter(shown);
	return [
		...posts.map((page) => ({ at: page.data.pubDate.valueOf(), title: page.fullTitle, page })),
		...(await smallwebSeries()).map(({ series, chapters }) => ({
			at: Math.max(...chapters.map((p) => p.data.pubDate.valueOf())),
			title: series.data.title,
			series,
		})),
	].sort((a, b) => b.at - a.at);
}

export const chapterLabel = (p: Page) =>
	p.part ? `#${p.part}${p.data.title ? `  ${p.data.title}` : ''}` : p.data.title || 'Introduction';

export type Targets = Map<string, { page: Page } | { series: Series }>;

let targets: Promise<Targets> | undefined;

export function linkTargets() {
	targets ??= (async () => {
		const map: Targets = new Map();
		for (const page of await smallwebPages()) map.set(page.href, { page });
		for (const { series } of await smallwebSeries()) map.set(series.href, { series });
		return map;
	})();
	return targets;
}

export async function article(
	page: Page,
	link: (to: { page: Page } | { series: Series }) => string,
): Promise<Article> {
	const map = await linkTargets();
	const origin = new URL(SITE).origin;
	return {
		title: page.fullTitle,
		date: page.data.pubDate,
		url: new URL(page.href, SITE).href,
		source: page.entry.body ?? '',
		mdx: page.entry.filePath?.endsWith('.mdx') ?? false,
		rewrite: (url) => {
			const u = new URL(url);
			if (u.origin !== origin) return undefined;
			const to = map.get(u.pathname.endsWith('/') ? u.pathname : `${u.pathname}/`);
			return to && link(to);
		},
	};
}
