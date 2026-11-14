import { z } from 'astro/zod';
import { Sourcing } from './sourcing';
import { ProductId } from './terms';
import { Processing } from './steps';

export const ProcessId = z.string().regex(/^[A-Za-z0-9+]+--[A-Za-z0-9+]+(~[a-z0-9]+(-[a-z0-9]+)*)?$/);
const Leg = z.strictObject({
	step: z.string().min(1).optional(),
	text: z.string().optional(),
	sources: Sourcing.optional(),
	processing: Processing.optional(),
});
export const Process = z
	.strictObject({
		from: z.array(ProductId).min(1),
		to: z.array(ProductId).min(1),
		industrial: z.boolean().optional(),
		step: z.string().min(1).optional(),
		variant: z.literal(true).optional(),
		text: z.string().optional(),
		sources: Sourcing.optional(),
		processing: Processing.optional(),
		groups: z.array(z.string().min(1).max(40)).min(1).optional(),
		legs: z.record(ProductId, Leg).optional(),
	})
	.refine((p) => !p.legs || (p.to.length > 1 && Object.keys(p.legs).every((id) => p.to.includes(id))), 'legs only on a process making several, and only for what it makes');
export const Processes = z.record(ProcessId, Process);

export const RankedWay = z
	.strictObject({
		process: ProcessId,
		share: z.number().min(0).max(100).optional(),
		sources: Sourcing.optional(),
	})
	.refine((w) => (w.share === undefined) === (w.sources === undefined), 'a share needs its sources, and only a share has them');
export const Ranking = z
	.strictObject({ ways: z.array(RankedWay).min(1) })
	.refine((r) => new Set(r.ways.map((w) => w.process)).size === r.ways.length, 'each way ranked once')
	.refine((r) => r.ways.every((w, i) => i === 0 || w.share === undefined || (r.ways[i - 1].share ?? -1) >= w.share), 'the rated first, by share, most first')
	.refine((r) => r.ways.reduce((sum, w) => sum + (w.share ?? 0), 0) <= 100.5, 'shares add up to no more than 100');
export const Rankings = z.record(ProductId, Ranking);
export type Process = z.infer<typeof Process>;
type Leg = z.infer<typeof Leg>;
export type Ranking = z.infer<typeof Ranking>;
export type RankedWay = z.infer<typeof RankedWay>;
