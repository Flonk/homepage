import { loadSite, newestFirst, type Page, type Series } from '../site';

export type Protocol = 'gopher' | 'gemini';
import about from './about.txt?raw';
import banner from './banner.txt?raw';
import type { Article } from './text';

export { ymd } from './text';

export const SITE = import.meta.env.SITE;

const shown = (p: Page) => !p.data.hidden && p.data.format === 'prose' && !p.series?.data.hidden;

export async function smallwebPages(protocol: Protocol) {
	return (await loadSite(protocol)).pages.filter(shown).sort(newestFirst);
}

export async function smallwebSeries(protocol: Protocol) {
	return (await loadSite(protocol)).series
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


export type Entry = { at: number; title: string } & ({ page: Page } | { series: Series });

export async function frontPage(protocol: Protocol): Promise<Entry[]> {
	const posts = (await loadSite(protocol)).posts.filter(shown);
	return [
		...posts.map((page) => ({ at: page.data.pubDate.valueOf(), title: badge(page, page.fullTitle), page })),
		...(await smallwebSeries(protocol)).map(({ series, chapters }) => ({
			at: Math.max(...chapters.map((p) => p.data.pubDate.valueOf())),
			title: series.data.title,
			series,
		})),
	].sort((a, b) => b.at - a.at);
}

const badge = (p: Page, title: string) => (p.data.protocols.includes('https') ? title : `🦫 ${title}`);

export const chapterLabel = (p: Page) =>
	p.part
		? `#${p.part}${p.data.title ? `  ${badge(p, p.data.title)}` : ''}`
		: badge(p, p.data.title || 'Introduction');

export type Targets = Map<string, { page: Page } | { series: Series }>;

const targets = new Map<Protocol, Promise<Targets>>();

export function linkTargets(protocol: Protocol) {
	if (!targets.has(protocol))
		targets.set(
			protocol,
			(async () => {
				const map: Targets = new Map();
				for (const page of await smallwebPages(protocol)) map.set(page.href, { page });
				for (const { series } of await smallwebSeries(protocol)) map.set(series.href, { series });
				return map;
			})(),
		);
	return targets.get(protocol)!;
}

export async function article(
	page: Page,
	protocol: Protocol,
	link: (to: { page: Page } | { series: Series }) => string,
): Promise<Article> {
	const map = await linkTargets(protocol);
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
