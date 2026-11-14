import { createHash } from 'node:crypto';
import type * as S from '../schema';
import type { waysOf } from '../ways';

export const chainsOf = (processes: Record<string, S.Process>, ways: ReturnType<typeof waysOf>) => {
	const drawn = [...new Set([...ways.into.keys()].map((id) => ways.drawn(id)!))];
	const above = (w: string) => ways.drawn(processes[w].from[0]);
	const hashes = new Map<string, string>();
	const hashOf = (w: string): string => {
		if (!hashes.has(w)) {
			const { from, to, step, variant, text, processing, legs } = processes[w];
			const up = above(w);
			const said = JSON.stringify({ from, to, step, variant, text, processing, legs });
			hashes.set(w, createHash('sha256').update(`${up ? hashOf(up) : ''}\n${said}`).digest('hex').slice(0, 16));
		}
		return hashes.get(w)!;
	};
	const chainOf = (w: string): string[] => {
		const up = above(w);
		return up ? [...chainOf(up), w] : [w];
	};
	const stale = (reconciled: Record<string, S.Reconciled>) => drawn.filter((w) => reconciled[w]?.hash !== hashOf(w));
	return { drawn, hashOf, chainOf, stale };
};
