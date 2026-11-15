import { type CollectionEntry, getCollection } from 'astro:content';

export type Post = CollectionEntry<'posts'>;
export type Chapter = CollectionEntry<'chapters'>;

export type Page = {
	href: string;
	entry: Post | Chapter;
	data: Post['data'];
	series?: Series;
	book?: Book;
	part?: string;
	fullTitle: string;
};

export type Book = {
	slug: string;
	href: string;
	title: string;
	number: number;
	chapters: Page[];
};

export type Series = {
	slug: string;
	href: string;
	data: CollectionEntry<'series'>['data'];
	chapters: Page[];
	hasIndex: boolean;
	books: Book[];
};

type Site = {
	posts: Page[];
	series: Series[];
	pages: Page[];
};

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

type Placed = {
	series: string;
	book: { folder: string; order: number; slug: string } | null;
	order: number;
	slug: string | null;
};

const numbered = (id: string, name: string, what: string) => {
	const m = name.match(/^(\d+)-(.+)$/);
	if (!m || !SLUG.test(m[2])) throw new Error(`series/${id}: ${what}`);
	return { order: Number(m[1]), slug: m[2] };
};

function placeChapter(id: string): Placed {
	const parts = id.split('/');
	const series = parts[0];
	const file = parts.at(-1)!;
	const book =
		parts.length === 3
			? { folder: parts[1], ...numbered(id, parts[1], 'a book is a folder NN-<slug>') }
			: null;
	if (file === 'index') {
		if (book) throw new Error(`series/${id}: a book has no index`);
		return { series, book, order: 0, slug: null };
	}
	return { series, book, ...numbered(id, file, 'a chapter is index.md(x) or NN-<slug>.md(x)') };
}

export type Protocol = 'https' | 'gopher' | 'gemini';

export async function loadSite(protocol: Protocol = 'https'): Promise<Site> {
	const [postEntries, chapterEntries, seriesEntries, bookEntries] = await Promise.all([
		getCollection('posts'),
		getCollection('chapters'),
		getCollection('series'),
		getCollection('books'),
	]);

	const posts: Page[] = postEntries.map((entry) => {
		const m = entry.id.match(/^\d{4}-\d{2}-\d{2}-(.+)$/);
		if (!m || !SLUG.test(m[1])) throw new Error(`posts/${entry.id}: a post is YYYY-MM-DD-<slug>.md(x)`);
		return { href: `/blog/${m[1]}/`, entry, data: entry.data, fullTitle: entry.data.title };
	});

	const placed = chapterEntries.map((entry) => ({ entry, ...placeChapter(entry.id) }));
	const series: Series[] = seriesEntries.map(({ id: slug, data }) => {
		const own = placed
			.filter((c) => c.series === slug)
			.sort((a, b) => (a.book?.order ?? 0) - (b.book?.order ?? 0) || a.order - b.order);
		if (!own.length) throw new Error(`series/${slug}: no chapters`);
		const inBooks = own.some((c) => c.book);
		const seen = new Set<string>();
		for (const c of own) {
			if (inBooks && !c.book && c.slug !== null)
				throw new Error(`series/${c.entry.id}: its series is in books, and this is in none`);
			const at = c.book ? `${c.book.order}.${c.order}` : String(c.order);
			if (seen.has(at)) throw new Error(`series/${slug}: two chapters numbered ${at}`);
			seen.add(at);
		}
		const s: Series = {
			slug,
			href: `/blog/${slug}/`,
			data,
			chapters: [],
			hasIndex: own[0].slug === null,
			books: [],
		};
		const books = new Map<string, Book>();
		const bookOf = ({ book: placed }: Placed): Book | undefined => {
			if (!placed) return undefined;
			let book = books.get(placed.folder);
			if (!book) {
				const meta = bookEntries.find((b) => b.id === `${slug}/${placed.folder}`);
				if (!meta) throw new Error(`series/${slug}/${placed.folder}: no book.json`);
				if (s.books.some((b) => b.slug === placed.slug))
					throw new Error(`series/${slug}: two books called ${placed.slug}`);
				book = {
					slug: placed.slug,
					href: `${s.href}${placed.slug}/`,
					title: meta.data.title,
					number: s.books.length + 1,
					chapters: [],
				};
				books.set(placed.folder, book);
				s.books.push(book);
			}
			return book;
		};
		s.chapters = own.map((c, i) => {
			const { title, part: named } = c.entry.data;
			const chapterData = data.hidden ? { ...c.entry.data, hidden: true } : c.entry.data;
			if (c.slug === null)
				return { href: s.href, entry: c.entry, data: chapterData, series: s, fullTitle: title };
			const book = bookOf(c);
			const part =
				named ?? (book ? `${book.number}.${book.chapters.length + 1}` : String(i + 1));
			const page: Page = {
				href: `${book?.href ?? s.href}${c.slug}/`,
				entry: c.entry,
				data: chapterData,
				series: s,
				book,
				part,
				fullTitle: `${data.title} #${part}${title ? `: ${title}` : ''}`,
			};
			book?.chapters.push(page);
			return page;
		});
		return s;
	});

	for (const c of placed)
		if (!series.some((s) => s.slug === c.series))
			throw new Error(`series/${c.series}: chapters but no series.json`);

	const taken = new Map<string, string>();
	const claim = (href: string, what: string) => {
		const was = taken.get(href);
		if (was) throw new Error(`${href}: both ${was} and ${what}`);
		taken.set(href, what);
	};
	for (const p of posts) claim(p.href, `posts/${p.entry.id}`);
	for (const s of series) {
		claim(s.href, `series/${s.slug}`);
		for (const b of s.books) claim(b.href, `series/${s.slug}/${b.slug}`);
		for (const c of s.chapters) if (c.href !== s.href) claim(c.href, `series/${c.entry.id}`);
	}

	const on = (p: Page) => p.data.protocols.includes(protocol);
	for (const s of series) {
		s.chapters = s.chapters.filter(on);
		for (const b of s.books) b.chapters = b.chapters.filter(on);
		s.books = s.books.filter((b) => b.chapters.length);
	}
	const kept = series.filter((s) => s.chapters.length);
	const shownPosts = posts.filter(on);
	return { posts: shownPosts, series: kept, pages: [...shownPosts, ...kept.flatMap((s) => s.chapters)] };
}

export const newestFirst = (a: Page, b: Page) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf();
