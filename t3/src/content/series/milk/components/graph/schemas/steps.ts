import { z } from 'astro/zod';
import { Sourcing, Own } from './sourcing';
import { Setting, Seconds, Celsius, Percent, PH, Bar, Millimetres } from './terms';

const Microbe = z.strictObject({
	name: z.string(),
	formerly: z.array(z.string()).optional(),
	kind: z.enum(['bacterium', 'yeast', 'mould', 'animal']),
	does: z.array(z.enum(['acid', 'aroma', 'gas', 'slime', 'alcohol', 'rind', 'ripening', 'probiotic'])).min(1).optional(),
	grows: z.enum(['mesophilic', 'thermophilic']).optional(),
	isolates: z.number().min(0).max(100).optional(),
	...Own,
});

const Inoculum = z.strictObject({
	microbes: z.array(Microbe),
	by: z.array(z.enum(['starter', 'backslop', 'grains', 'wild', 'vessel', 'place'])).min(1).optional(),
	dose: Percent.optional(),
	vessel: z.string().optional(),
});

const Sentence = z
	.string()
	.min(1)
	.refine((s) => !/[.!?]\s+[A-Z][a-z]+\s/.test(s.trim()), 'one sentence');
const Held = {
	temperature: Celsius.optional(),
	seconds: Seconds.optional(),
	humidity: Percent.optional(),
	note: Sentence.optional(),
	minor: z.literal(true).optional(),
	...Own,
};
export const HeatTreatment = z.strictObject({
	type: z.literal('heat'),
	does: z.enum(['heat', 'melt', 'cook', 'cool']),
	...Held,
});
export const Ferment = z.strictObject({
	type: z.literal('ferment'),
	does: z.enum(['incubate', 'ripen', 'smear', 'pierce']),
	kinds: z.array(z.enum(['lactic', 'yeast', 'mould', 'smear', 'propionic', 'animal'])).min(1).optional(),
	adds: Inoculum.optional(),
	...Held,
	pH: PH.optional(),
	acidity: Percent.optional(),
	alcohol: Percent.optional(),
});
export const Drying = z.strictObject({
	type: z.literal('dry'),
	...Held,
});
const Of = { of: z.string().min(1).max(20).optional() };
const Pasteurise = z.strictObject({ type: z.literal('pasteurise'), ...Held });
const Homogenise = z.strictObject({ type: z.literal('homogenise'), bar: Bar.optional(), ...Of, ...Held });
const Coagulate = z.strictObject({
	type: z.literal('coagulate'),
	by: Setting.optional(),
	with: z.string().min(1).max(30).optional(),
	...Of,
	pH: PH.optional(),
	...Held,
});
const Churn = z.strictObject({ type: z.literal('churn'), ...Of, ...Held });
const Stretch = z.strictObject({ type: z.literal('stretch'), into: z.string().min(1).max(20).optional(), ...Of, ...Held });
const Smoke = z.strictObject({ type: z.literal('smoke'), over: z.string().min(1).max(30).optional(), ...Of, ...Held });
const Brine = z.strictObject({ type: z.literal('brine'), strength: Percent.optional(), ...Held });
const Drain = z.strictObject({ type: z.literal('drain'), by: z.enum(['hang', 'cloth', 'mould', 'sieve']).optional(), ...Held });
export const Cut = z.strictObject({ type: z.literal('cut'), how: z.enum(['cut', 'mill', 'grind', 'crumble', 'shred']).optional(), size: Millimetres.optional(), ...Held });
const Press = z.strictObject({ type: z.literal('press'), ...Held });
const Mould = z.strictObject({ type: z.literal('mould'), ...Held });
export const Separate = z.strictObject({
	type: z.literal('separate'),
	off: z.enum(['cream', 'fat', 'curd', 'skin', 'whey', 'solids', 'spores']).optional(),
	by: z.enum(['gravity', 'centrifuge']).optional(),
	fat: Percent.optional(),
	...Of,
	...Held,
});
const Evaporate = z.strictObject({ type: z.literal('evaporate'), under: z.enum(['open', 'vacuum']).optional(), solids: Percent.optional(), ...Of, ...Held });
const Filter = z.strictObject({ type: z.literal('filter'), by: z.literal('cloth').optional(), ...Held });
const Microfilter = z.strictObject({ type: z.literal('microfilter'), ...Of, ...Held });
const Ultrafilter = z.strictObject({ type: z.literal('ultrafilter'), ...Of, ...Held });
const Nanofilter = z.strictObject({ type: z.literal('nanofilter'), ...Of, ...Held });
const Diafilter = z.strictObject({ type: z.literal('diafilter'), ...Of, ...Held });
const Standardise = z.strictObject({ type: z.literal('standardise'), fat: Percent.optional(), ...Of, ...Held });
const WashCurd = z.strictObject({ type: z.literal('washCurd'), share: Percent.optional(), ...Held });
const Wash = z.strictObject({ type: z.literal('wash'), what: z.string().min(1).optional(), in: z.string().min(1).optional(), ...Held });
const Acidify = z.strictObject({ type: z.literal('acidify'), with: z.string().min(1).optional(), pH: PH.optional(), ...Held });
const Add = z.strictObject({ type: z.literal('add'), what: z.string().min(1).optional(), share: Percent.optional(), ...Held });
const CustomStep = z.strictObject({
	type: z.literal('custom'),
	name: z.string().min(1).max(20),
	...Held,
});
export const Processing = z.strictObject({
	steps: z.array(z.discriminatedUnion('type', [Pasteurise, Homogenise, Coagulate, Churn, Stretch, Smoke, Brine, Drain, Cut, Press, Mould, Separate, Evaporate, Filter, Microfilter, Ultrafilter, Nanofilter, Diafilter, Acidify, WashCurd, Wash, Standardise, Add, HeatTreatment, Ferment, Drying, CustomStep])).min(1),
	text: z.string().optional(),
	sources: Sourcing,
});

export const How = z.object({
	label: z.string().optional(),
	text: z.string().optional(),
	sources: Sourcing,
	processing: Processing.optional(),
});
export type How = z.infer<typeof How>;
export type Ferment = z.infer<typeof Ferment>;
export type Processing = z.infer<typeof Processing>;
export type ProcessingStep = Processing['steps'][number];
export type HeatTreatment = z.infer<typeof HeatTreatment>;
type Coagulate = z.infer<typeof Coagulate>;
export type Drying = z.infer<typeof Drying>;
export type Separate = z.infer<typeof Separate>;
