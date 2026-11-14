import { z } from 'astro/zod';

const Link = z.object({ name: z.string().min(1), url: z.url() });
const Verification = z.strictObject({ verifiedAt: z.iso.date(), reason: z.string().min(1) });
const Verified = { verification: Verification.nullable().optional() };
export const Sources = z.object({
	links: z.array(Link).min(1),
	text: z.string().min(1),
	...Verified,
});
const Unsourced = z.object({ unsourced: z.literal(true), text: z.string().min(1), ...Verified });
export const Sourcing = z.union([Sources, Unsourced]);
export const Own = { sources: Sourcing.optional() };
export type Sources = z.infer<typeof Sources>;
export type Sourcing = z.infer<typeof Sourcing>;
