import { z } from 'astro/zod';

const RegionId = z.string().regex(/^[A-Z]{2}(-[A-Z0-9]{1,3})?$/);
export const Region = z.strictObject({
	id: RegionId,
	name: z.string().min(1),
	kind: z.string().min(1).optional(),
	parent: RegionId.optional(),
});
export type Region = z.infer<typeof Region>;
export const Regions = z
	.strictObject({ source: z.string().min(1), regions: z.array(Region).min(1) })
	.refine(({ regions }) => new Set(regions.map((r) => r.id)).size === regions.length, 'each region once')
	.refine(({ regions }) => {
		const ids = new Set(regions.map((r) => r.id));
		return regions.every((r) => !r.parent || ids.has(r.parent));
	}, 'every parent a region')
	.refine(({ regions }) => regions.every((r) => (r.parent === undefined) === (r.kind === undefined)), 'countries have no parent and no kind, their parts both');
