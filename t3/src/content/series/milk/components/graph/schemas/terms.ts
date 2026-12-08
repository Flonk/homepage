import { z } from 'astro/zod';
import { Sourcing, Own } from './sourcing';

export const Country = z.string().regex(/^[A-Z]{2}$/);
export const ProductId = z.string().regex(/^[a-z][A-Za-z0-9]*$/);
export const Firm = z.enum(['fresh', 'soft', 'semi-soft', 'semi-hard', 'hard', 'extra-hard']);
export const Protected = z.enum(['PDO', 'PGI', 'TSG']);
export const Rind = z.enum(['washed', 'none', 'natural', 'bloomy', 'brine', 'other', 'waxed']);
export const Setting = z.enum(['rennet', 'rennet-acid', 'acid', 'acid-heat', 'plant', 'heat']);
export const Cooked = z.enum(['unheated', 'warmed', 'cooked']);
export const Days = z.tuple([z.number().min(0), z.number().min(0)]).refine(([a, b]) => a <= b, 'from the least to the most');

export const Range = z
	.strictObject({ min: z.number().optional(), max: z.number().optional(), about: z.boolean().optional() })
	.refine((r) => r.min !== undefined || r.max !== undefined, 'a range needs a least or a most')
	.refine((r) => r.min === undefined || r.max === undefined || r.min <= r.max, 'a range runs from its least to its most');
const within = (lo: number, hi: number, unit: string) =>
	Range.refine((r) => [r.min, r.max].every((x) => x === undefined || (x >= lo && x <= hi)), `${unit} from ${lo} to ${hi}`);
export const Seconds = within(0, 3.2e9, 'seconds');
export const Celsius = within(-60, 300, '°C');
export const Percent = within(0, 100, 'percent');
export const PH = within(0, 14, 'pH');
export const Bar = within(0, 2000, 'bar');
export const Millimetres = within(0, 1000, 'mm');

export const Beast = z.enum(['cow', 'sheep', 'goat', 'horse', 'donkey', 'buffalo', 'camel', 'yak', 'reindeer', 'human']);
export const MOST_COUNTRIES = 4;

export const Picture = z.object({
	file: z.string(),
	author: z.string(),
	license: z.string(),
	sources: Sourcing,
});

export const About = z.object({ text: z.string(), sources: Sourcing });
export const Wikipedia = z.strictObject({
	lang: z.string().min(2),
	title: z.string().min(1),
	url: z.url(),
	lead: z.string().min(1),
	translated: z.literal(true).optional(),
});

export const Beasts = z
	.array(Beast)
	.min(1)
	.refine((bs) => new Set(bs).size === bs.length, 'each animal once');

export const Group = z.strictObject({ name: z.string().min(1), ids: z.array(ProductId).min(1), ...Own });

export const Figure = z.object({ tonnes: z.number().nonnegative(), year: z.number().int().optional(), sources: Sourcing });
export const Production = z.array(Figure).min(1);

export const WorldMap = z.object({
	height: z.number(),
	countries: z.record(
		Country,
		z.object({
			name: z.string(),
			label: z.tuple([z.number(), z.number()]),
			rings: z.array(z.array(z.number()).refine((r) => r.length % 2 === 0, 'x, y pairs')),
		}),
	),
	sources: Sourcing,
});
export type Beast = z.infer<typeof Beast>;
export type Beasts = z.infer<typeof Beasts>;
export type Firm = z.infer<typeof Firm>;
export type Picture = z.infer<typeof Picture>;
export type About = z.infer<typeof About>;
export type Figure = z.infer<typeof Figure>;
export type Production = z.infer<typeof Production>;
export const drawnFigure = (production: Production) => production[0];
export type Protected = z.infer<typeof Protected>;
export type Setting = z.infer<typeof Setting>;
export type Cooked = z.infer<typeof Cooked>;
export type Group = z.infer<typeof Group>;
export type Range = z.infer<typeof Range>;

export const FamousCheeses = z.strictObject({
	about: z.string().min(1),
	sources: z.array(z.strictObject({ name: z.string().min(1), url: z.url(), measures: z.string().min(1) })).min(1),
	cheeses: z.array(z.strictObject({ rank: z.number().int().positive(), id: z.string().nullable(), name: z.string().min(1), tonnes: z.number().positive().nullable(), basis: z.string().min(1) })),
});
