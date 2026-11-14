import { z } from 'astro/zod';
import { Sourcing } from './sourcing';
import { Country, Percent, Range, Picture, About } from './terms';

const AnimalId = z.string().regex(/^[a-z][A-Za-z0-9]*$/);
const AnimalKind = z.enum(['group', 'species', 'type', 'breed']);
const TaxonRank = z.enum(['class', 'order', 'suborder', 'family', 'subfamily', 'tribe', 'genus', 'species', 'subspecies']);
const Year = z.number().int().min(1900).max(2100);

const Taxon = z.strictObject({ name: z.string().min(1), rank: TaxonRank, sources: Sourcing });

const Domestication = z.strictObject({
	where: z.string().min(1),
	regions: z.array(Country).min(1).optional(),
	yearsAgo: Range,
	text: z.string().min(1),
	sources: Sourcing,
});

const Origin = z.strictObject({
	regions: z.array(Country).min(1).max(4),
	place: z.string().min(1).optional(),
	formed: Range.optional(),
	sources: Sourcing,
});

const MilkShare = z.strictObject({
	mt: z.number().nonnegative(),
	year: Year,
	estimated: z.literal(true).optional(),
	sources: Sourcing,
});

const Head = z.strictObject({
	count: z.number().int().nonnegative(),
	year: Year,
	where: z.union([z.literal('world'), Country]),
	milked: z.literal(true).optional(),
	estimated: z.literal(true).optional(),
	sources: Sourcing,
});

const Yield = z
	.strictObject({
		perLactation: Range.optional(),
		lactationDays: Range.optional(),
		perYear: Range.optional(),
		where: Country.optional(),
		year: Year.optional(),
		sources: Sourcing,
	})
	.refine((y) => y.perLactation || y.perYear, 'a yield per lactation or per year');

const MilkComposition = z
	.strictObject({
		fat: Percent.optional(),
		protein: Percent.optional(),
		lactose: Percent.optional(),
		solids: Percent.optional(),
		sources: Sourcing,
	})
	.refine((c) => c.fat || c.protein || c.lactose || c.solids, 'at least one of fat, protein, lactose, solids');

const Purpose = z.enum(['dairy', 'dual-purpose', 'meat', 'draught', 'wool', 'fibre', 'riding', 'transport', 'companionship']);
const Purposes = z.strictObject({ purposes: z.array(Purpose).min(1), sources: Sourcing });

const RiskStatus = z.enum(['not at risk', 'vulnerable', 'endangered', 'critical', 'critical-maintained', 'endangered-maintained', 'extinct', 'unknown']);
const Risk = z.strictObject({ status: RiskStatus, year: Year.optional(), sources: Sourcing });

const AnimalFact = z.strictObject({ k: z.string().min(1), v: z.string().min(1), sources: Sourcing });

export const Animal = z
	.strictObject({
		label: z.string().min(1),
		aka: z.array(z.string().min(1)).optional(),
		names: Sourcing.optional(),
		kind: AnimalKind,
		parent: z.union([z.literal('milk'), AnimalId]),
		taxon: Taxon.optional(),
		about: About,
		picture: Picture.optional(),
		domestication: Domestication.optional(),
		origin: Origin.optional(),
		milk: MilkShare.optional(),
		head: z.array(Head).min(1).optional(),
		yield: Yield.optional(),
		composition: MilkComposition.optional(),
		purposes: Purposes.optional(),
		risk: Risk.optional(),
		facts: z.array(AnimalFact).min(1).optional(),
		confidence: z.enum(['high', 'medium', 'low']),
		gaps: z.string().min(1).optional(),
	})
	.refine((a) => a.kind === 'breed' || a.taxon, { message: 'a group, species or type needs its taxon', path: ['taxon'] })
	.refine((a) => (a.kind !== 'species' && a.kind !== 'type') || a.milk, { message: 'a species or type needs its milk (MilkShare), estimated if need be', path: ['milk'] })
	.refine((a) => a.kind !== 'species' || a.domestication || a.parent === 'primates', { message: 'a species needs where it was first kept', path: ['domestication'] })
	.refine((a) => a.kind !== 'breed' || a.origin, { message: 'a breed needs where it is from', path: ['origin'] })
	.refine((a) => (a.kind === 'group') === (a.parent === 'milk'), { message: 'only a group hangs from milk itself', path: ['parent'] });

export type Animal = z.infer<typeof Animal>;
