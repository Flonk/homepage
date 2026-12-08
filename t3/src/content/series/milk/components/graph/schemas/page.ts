import { z } from 'astro/zod';
import { Sourcing } from './sourcing';
import { Country, ProductId, Firm, Protected, Cooked, Days, About, Wikipedia, Beasts, Figure } from './terms';
import { Composition, Node } from './node';

export const Chip = z.strictObject({ title: z.string(), said: z.string(), done: z.string(), microbes: z.string().optional(), note: z.string().optional() });
export const PicturePage = z.strictObject({ src: z.string(), credit: z.string(), author: z.string(), license: z.string(), source: z.string() });
const ListedCheese = z.strictObject({
	id: ProductId,
	label: z.string(),
	aka: z.array(z.string()).optional(),
	image: PicturePage.optional(),
	fame: z.number().int().optional(),
	standing: z.enum(['famous', 'pick', 'outlier']).optional(),
	wikipedia: Wikipedia.optional(),
	about: About.optional(),
	regions: z.array(Country).min(1).optional(),
	beasts: Beasts.optional(),
});
const RowPage = z.strictObject({ k: z.string(), v: z.string() });
export const HowPage = z.strictObject({
	label: z.string().optional(),
	text: z.string().optional(),
	sources: Sourcing.optional(),
	holds: z.array(Chip).optional(),
	fermented: z.literal(true).optional(),
});
export const ProductionPage = z.strictObject({ tonnes: z.number().nonnegative(), year: z.number().int().optional(), percent: z.number().min(0), sources: Sourcing, figures: z.array(Figure).optional(), partial: z.literal(true).optional() });
export const PageNode = z.strictObject({
	id: z.string(),
	label: z.string(),
	aka: z.array(z.string()).optional(),
	offTable: z.array(z.string()).optional(),
	everyone: z.array(ListedCheese).optional(),
	image: PicturePage.optional(),
	about: About.optional(),
	wikipedia: Wikipedia.optional(),
	named: z.array(z.string()).optional(),
	regions: z.array(Country).min(1).optional(),
	how: HowPage.optional(),
	groups: z.array(z.string()).optional(),
	step: z.string().optional(),
	scale: Node.shape.scale,
	at: z.number().optional(),
	panel: z.boolean().optional(),
	table: z.strictObject({ down: z.enum(['firm', 'beast']), rows: z.array(z.string()), columns: z.array(z.string()).optional() }).optional(),
	below: ProductId.optional(),
	link: ProductId.optional(),
	beasts: Beasts.optional(),
	group: z.number().int(),
	niche: z.union([z.literal(0), z.literal(1), z.literal(2)]),
	production: ProductionPage.optional(),
	composition: Composition.optional(),
	facts: z.array(RowPage).optional(),
	raw: z.literal(true).optional(),
	live: z.literal(true).optional(),
	sources: Sourcing.optional(),
	example: z.literal(true).optional(),
	rank: z.number().int().optional(),
	axes: z
		.strictObject({ firm: Firm, days: Days, timeless: z.literal(true).optional(), row: z.string().optional(), column: z.string().optional() })
		.optional(),
	protected: Protected.optional(),
	cooked: Cooked.optional(),
	standing: z.enum(['famous', 'pick', 'outlier']).optional(),
	fame: z.number().int().positive().optional(),
	unsure: z.string().optional(),
});
export const SplitPage = z.strictObject({ from: ProductId, step: z.string().optional(), how: HowPage.optional(), ids: z.array(ProductId).min(2) });
export const Payload = z.strictObject({
	light: z.number().gt(0).lt(1),
	groups: z.array(z.strictObject({ name: z.string() })),
	splits: z.array(SplitPage),
	firms: z.array(Firm),
	nodes: z.array(PageNode),
	links: z.array(z.strictObject({ source: z.string(), target: z.string(), weight: z.number() })),
	animals: z.strictObject({ nodes: z.array(PageNode), links: z.array(z.strictObject({ source: z.string(), target: z.string(), weight: z.number() })) }).optional(),
});
export type SplitPage = z.infer<typeof SplitPage>;
export type Chip = z.infer<typeof Chip>;
export type PicturePage = z.infer<typeof PicturePage>;
type RowPage = z.infer<typeof RowPage>;
export type HowPage = z.infer<typeof HowPage>;
export type PageNode = z.infer<typeof PageNode>;
export type ProductionPage = z.infer<typeof ProductionPage>;
export type Payload = z.infer<typeof Payload>;
