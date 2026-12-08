import { z } from 'astro/zod';
import { Own } from './sourcing';
import { Country, ProductId, Firm, Protected, Rind, Setting, Cooked, Days, Percent, PH, Picture, About, Wikipedia, Beasts, Production } from './terms';

export const Composition = z.strictObject({
	fat: Percent.optional(),
	fatInDryMatter: Percent.optional(),
	moisture: Percent.optional(),
	protein: Percent.optional(),
	lactose: Percent.optional(),
	sugar: Percent.optional(),
	solids: Percent.optional(),
	alcohol: Percent.optional(),
	pH: PH.optional(),
	...Own,
});
const Fact = z.strictObject({ k: z.string().min(1), v: z.string().min(1), ...Own });

export const Node = z
	.strictObject({
		label: z.string().min(1),
		aka: z.array(z.string().min(1)).optional(),
		example: z.literal(true).optional(),
		hidden: z.literal('HIDDEN_DUE_TO_OVERLOAD').optional(),
		branded: z.strictObject({ significant: z.boolean(), why: z.string().min(1) }).optional(),
		comment: z.string().optional(),
		scale: z.strictObject({ name: z.string(), unit: z.string(), to: z.number(), every: z.number(), px: z.number().positive().optional() }).optional(),
		at: z.number().optional(),
		panel: z.boolean().optional(),
		table: z
			.strictObject({
				across: z.enum(['days', 'setting']),
				down: z.enum(['firm', 'beast']),
				picks: z.array(z.strictObject({ id: ProductId, why: z.string().min(1) })).min(1).max(6),
			})
			.optional(),
		below: ProductId.optional(),
		link: ProductId.optional(),
		niche: z.union([z.literal(0), z.literal(1)]).optional(),
		light: z.literal(true).optional(),
		cheese: z.literal(true).optional(),
		ripened: z.literal(true).optional(),
		examples: z.array(ProductId).optional(),
		family: ProductId.optional(),
		also: ProductId.optional(),
		about: About.optional(),
		wikipedia: Wikipedia.optional(),
		picture: Picture.optional(),
		regions: z.array(Country).min(1).optional(),
		beasts: Beasts.optional(),
		firm: Firm.optional(),
		days: Days.optional(),
		estimated: z.literal(true).optional(),
		setting: z.union([Setting, z.literal('none')]).optional(),
		cooked: Cooked.optional(),
		rind: Rind.optional(),
		protected: Protected.optional(),
		place: z
			.strictObject({
				region: z.string().optional(),
				lat: z.number().min(-90).max(90).optional(),
				lon: z.number().min(-180).max(180).optional(),
				x: z.number().optional(),
				y: z.number().optional(),
				located: z.enum(['hint', 'knowledge', 'guess']).optional(),
			})
			.refine((p) => (p.x === undefined) === (p.y === undefined), 'x and y together')
			.optional(),
		confidence: z.enum(['high', 'medium', 'low']).optional(),
		raw: z.literal(true).optional(),
		live: z.literal(true).optional(),
		composition: Composition.optional(),
		facts: z.array(Fact).min(1).optional(),
		production: Production.optional(),
		...Own,
	})
	.refine((n) => !n.example || [n.scale, n.at, n.examples, n.panel, n.table].every((x) => x === undefined), 'an example has no ruler, no place on one, and no examples of its own');
export const Nodes = z.record(ProductId, Node);
export type Node = z.infer<typeof Node>;
export type Composition = z.infer<typeof Composition>;
type Fact = z.infer<typeof Fact>;
