import { glob } from 'astro/loaders';
import { defineCollection, type SchemaContext, z } from 'astro:content';

export const PROTOCOLS = ['https', 'gopher', 'gemini'] as const;

const protocols = z
	.preprocess(
		(v) => (typeof v === 'string' ? v.split(',').map((s) => s.trim()).filter(Boolean) : v),
		z.array(z.enum(PROTOCOLS)).min(1),
	)
	.default([...PROTOCOLS]);

const page = ({ image }: SchemaContext) =>
	z.object({
		title: z.string(),
		part: z.string().optional(),
		description: z.string().default(''),
		format: z.enum(['prose', 'deck', 'tour']).default('prose'),
		ground: z.enum(['light', 'dark']).default('light'),
		deckSplit: z.number().min(20).max(80).default(50),
		deckLayout: z.enum(['stacked', 'sidebar']).default('stacked'),
		accent: z.string().optional(),
		chromeShift: z.number().optional(),
		chromeGrain: z.number().int().min(0).max(3).optional(),
		hidden: z.boolean().default(false),
		protocols,
		hn: z.string().url().optional(),
		pubDate: z.coerce.date(),
		updatedDate: z.coerce.date().optional(),
		heroImage: image().optional(),
	});

const posts = defineCollection({
	loader: glob({ base: './src/content/posts', pattern: '*.{md,mdx}' }),
	schema: page,
});

const chapters = defineCollection({
	loader: glob({
		base: './src/content/series',
		pattern: ['*/*.{md,mdx}', '*/[0-9]*-*/*.{md,mdx}'],
		generateId: ({ entry }) => entry.replace(/\.mdx?$/, ''),
	}),
	schema: page,
});

const series = defineCollection({
	loader: glob({
		base: './src/content/series',
		pattern: '*/series.json',
		generateId: ({ entry }) => entry.split('/')[0],
	}),
	schema: z.object({
		title: z.string(),
		blurb: z.string().optional(),
		cover: z
			.union([
				z.object({
					src: z.string(),
					position: z.string().optional(),
					ink: z.boolean().optional(),
					backdrop: z.string().optional(),
					credit: z.string().optional(),
				}),
				z.object({ tex: z.string(), size: z.string().optional() }),
			])
			.optional(),
		wip: z.boolean().default(false),
		hidden: z.boolean().default(false),
		foldTree: z.boolean().default(false),
		designSystem: z.boolean().default(false),
	}),
});

const books = defineCollection({
	loader: glob({
		base: './src/content/series',
		pattern: '*/[0-9]*-*/book.json',
		generateId: ({ entry }) => entry.split('/').slice(0, 2).join('/'),
	}),
	schema: z.object({ title: z.string() }),
});

export const collections = { posts, chapters, series, books };
