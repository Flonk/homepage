import type * as S from './schema';

export const waysOf = (processes: Record<string, S.Process>, rankings: Record<string, S.Ranking>) => {
	const into = new Map<string, string[]>();
	const outOf = new Map<string, string[]>();
	for (const [id, p] of Object.entries(processes).sort(([a], [b]) => (a < b ? -1 : 1))) {
		for (const to of p.to) into.set(to, [...(into.get(to) ?? []), id]);
		for (const from of p.from) outOf.set(from, [...(outOf.get(from) ?? []), id]);
	}
	const ranked = (node: string) => {
		const ways = into.get(node) ?? [];
		const listed = (rankings[node]?.ways ?? []).map((w) => w.process).filter((w) => ways.includes(w));
		return [...listed, ...ways.filter((w) => !listed.includes(w))];
	};
	const drawn = (node: string): string | undefined => ranked(node)[0];
	const problems = (): string[] =>
		Object.entries(rankings).flatMap(([node, r]) =>
			r.ways.filter((w) => !(into.get(node) ?? []).includes(w.process)).map((w) => `rankings/${node}.json ranks ${w.process}, which does not lead to ${node}`),
		);
	const unranked = (node: string) => (rankings[node] ? ranked(node).filter((w) => !rankings[node].ways.some((r) => r.process === w)) : []);
	return { into, outOf, ranked, drawn, problems, unranked };
};
