import { z } from 'astro/zod';
import { ProcessId } from './process';
import { ProductId } from './terms';

export const Reconciled = z.strictObject({
	hash: z.string().regex(/^[0-9a-f]{16}$/).optional(),
	verdict: z.enum(['ok', 'fixed', 'flagged']),
	notes: z.string().min(1).optional(),
	move: z.strictObject({ to: ProductId, why: z.string().min(1) }).optional(),
	model: z.string().min(1).optional(),
	date: z.iso.date().optional(),
});
export const Reconciliations = z.record(ProcessId, Reconciled);
export type Reconciled = z.infer<typeof Reconciled>;
