import MAP from '../../data/map.json';
import FAMOUS_CHEESES from '../../data/famous-cheeses.json';
import * as S from './schema';
import { GROUPS, LIGHT } from '../../data/families';
import fs from 'node:fs';
import path from 'node:path';
import { DIR, load, loadAnimals, loadReconciled } from './source';
import { herdOf } from './build/herd';
import { waysOf } from './ways';
import { WORLD_MILK } from '../../data/world';
import { page as howPage, type Told } from './render/How';
import { tellUnsourced } from './build/sources';
import { panelsOf } from './build/panels';
import { mustAll, placed } from './build/must';
import { withoutMinorBrands } from './build/brands';
import { cheesesOf } from './build/cheeses';
import { tablesOf } from './build/tables';
import { chainsOf } from './build/reconcile';
import { page as picturePage } from './render/Picture';
import { about as cheeseAbout, facts as cheeseFacts } from './render/Cheese';

type Node = S.Node;

const { nodes, processes, rankings } = withoutMinorBrands(load());
S.Group.array().parse(GROUPS);
const all = Object.entries(nodes);
const products = all.filter(([, n]) => !n.example);
const isProduct = (id: string) => id in nodes && !nodes[id].example;
const isExample = (id: string) => id in nodes && !!nodes[id].example;

for (const [id, p] of Object.entries(processes)) {
	if (id.split('~')[0] !== `${p.from.join('+')}--${p.to.join('+')}`) throw new Error(`MilkGraph: process ${id} is not named for its from and to`);
	mustAll([...p.from, ...p.to], (x) => x in nodes, `process ${id} names unknown`);
}
const ways = waysOf(processes, rankings);
const wrong = ways.problems();
if (wrong.length) throw new Error(`MilkGraph: ${wrong.join('; ')}`);
mustAll(Object.keys(rankings), (id) => id in nodes, 'a ranking of what is no node:');
for (const id of Object.keys(rankings)) if (ways.unranked(id).length) console.warn(`MilkGraph: ${id} has ways not in its ranking yet, ranked last: ${ways.unranked(id).join(', ')}`);
const drawnWay = new Map<string, S.Process>();
for (const id of ways.into.keys()) drawnWay.set(id, processes[ways.drawn(id)!]);
const grouped = new Map<string, Set<S.Process>>();
for (const p of new Set(drawnWay.values()))
	for (const name of p.groups ?? []) {
		const key = `${p.from[0]}: ${name}`;
		grouped.set(key, (grouped.get(key) ?? new Set()).add(p));
	}
const alone = [...grouped].filter(([, ps]) => ps.size < 2).map(([key]) => key);
if (alone.length) console.warn(`MilkGraph: groups nothing else drawn from the same parent is in: ${alone.join(', ')}`);
const waysInto = ways.into;
const fromOf = (id: string) => {
	const p = drawnWay.get(id);
	if (!p) return undefined;
	if (p.from.length > 1) throw new Error(`MilkGraph: ${id} is drawn made from ${p.from.join(' and ')}, a blend, which the tree has no room for`);
	return p.from[0];
};
const wayIn = (id: string): (Told & { step?: string }) | undefined => {
	const p = drawnWay.get(id);
	if (!p) return undefined;
	if (p.to.length < 2) return { step: p.step, text: p.text, sources: p.sources, processing: p.processing };
	const leg = p.legs?.[id] ?? {};
	const steps = leg.processing?.steps ?? [];
	const vouched = leg.processing?.sources ?? p.processing?.sources;
	return { step: leg.step, text: leg.text, sources: leg.sources ?? p.sources, processing: steps.length && vouched ? { steps, sources: vouched } : undefined };
};
const major = (processing: Told['processing']) => {
	const steps = processing?.steps.filter((s) => !s.minor) ?? [];
	return steps.length ? { ...processing!, steps } : undefined;
};
const told = ({ text, sources, processing }: Told) => (text || sources || major(processing) ? howPage({ text, sources, processing: major(processing) }) : undefined);
const flat = (label: string) => label.replace(/\n/g, ' ');

const ofProduct = new Map<string, string>();
for (const [id, n] of products) {
	mustAll(n.examples ?? [], isExample, `${id} names as its example what is no example:`);
	mustAll(n.examples ?? [], (x) => !ofProduct.has(x), `named by two products:`);
	for (const x of n.examples ?? []) ofProduct.set(x, id);
}
for (const [id, p] of Object.entries(processes)) {
	const toExamples = p.to.filter(isExample);
	if (!p.variant && toExamples.length) throw new Error(`MilkGraph: ${id} leads to an example, ${toExamples[0]}, but is no variant arrow`);
	if (p.variant) mustAll(p.to, (x) => p.from.length === 1 && ofProduct.get(x) === p.from[0], `${id} is a variant arrow, but not from the product naming as its example`);
}
for (const [id, n] of all) {
	mustAll([n.family, n.also].filter((f) => f !== undefined), isProduct, `${id} is of an unknown family:`);
	if (n.example && !ofProduct.has(id) && !n.family) throw new Error(`MilkGraph: ${id} is an example of nothing`);
}

for (const [id, { at, link, below }] of products) {
	const from = fromOf(id);
	const step = wayIn(id)?.step;
	const ruled = at !== undefined;
	if (ruled && !nodes[from!]?.scale) throw new Error(`MilkGraph: ${id} has a value on a ruler, but ${from} has none`);
	const split = (drawnWay.get(id)?.to.length ?? 0) > 1;
	if (step && !split) throw new Error(`MilkGraph: ${id} has the step "${step}", but only splits are labelled`);
	const gap = (n: Node) => Math.abs(n.at! - at!);
	if (ruled && products.some(([o, n]) => o !== id && fromOf(o) === from && gap(n) > 0 && gap(n) < 1)) throw new Error(`MilkGraph: ${id} is too near another on its ruler`);
	if (link !== undefined && (!isProduct(link) || nodes[link].link)) throw new Error(`MilkGraph: ${id} links to ${link}, which is not a product`);
	if (link !== undefined && nodes[id].examples?.length) throw new Error(`MilkGraph: ${id} links to ${link}, so its examples belong there`);
	if (ruled && nodes[id].examples?.length) throw new Error(`MilkGraph: ${id} hangs under a ruler, which leaves no room for examples`);
	if (ruled && products.some(([o]) => fromOf(o) === id)) throw new Error(`MilkGraph: ${id} hangs under a ruler, which leaves no room for anything made from it`);
	if (below !== undefined && fromOf(below) !== from) throw new Error(`MilkGraph: ${id} is drawn below ${below}, which is no sibling of it`);
	mustAll((waysInto.get(id) ?? []).flatMap((w) => processes[w].from), isProduct, `${id} is made from what is no product:`);
	for (let up = from, seen = new Set([id]); up !== undefined; up = fromOf(up)) {
		if (seen.has(up)) throw new Error(`MilkGraph: ${id} is made from itself`);
		seen.add(up);
	}
	if (!nodes[link ?? id].about) throw new Error(`MilkGraph: nothing said about ${id}`);
}

const groupOf = placed(GROUPS, 'group', isProduct);
mustAll(products.map(([id]) => id), (id) => id === 'raw' || groupOf.has(id), 'in no group:');
const splits: S.SplitPage[] = Object.entries(processes).flatMap(([id, p]) => {
	if (p.to.length < 2 || !p.to.some(isProduct)) return [];
	mustAll(p.to, (to) => isProduct(to) && drawnWay.get(to) === p, `${id} splits into what is not drawn made by it:`);
	if (p.from.length > 1 || !(p.step || major(p.processing))) throw new Error(`MilkGraph: ${id} splits, so needs one input and a step or processing steps`);
	if (p.step) mustAll(p.to, (to) => !p.legs?.[to]?.step?.startsWith(p.step!), `repeats the step "${p.step}" it is split off by:`);
	return [{ from: p.from[0], step: p.step, how: told({ text: p.text, sources: p.sources, processing: p.processing }), ids: p.to }];
});

const map = S.WorldMap.parse(MAP);
mustAll(all.flatMap(([, n]) => n.regions ?? []), (c) => c in map.countries, 'not a country on the map:');
const FLAGS = path.resolve(DIR, '../../../../../public/assets/flags');
mustAll(new Set(all.flatMap(([, n]) => n.regions ?? [])), (c) => fs.existsSync(path.join(FLAGS, `${c.toLowerCase()}.webp`)), 'no flag in public/assets/flags for');

tellUnsourced(nodes, processes, rankings, map);
const chains = chainsOf(processes, ways);
const unreconciled = chains.stale(loadReconciled()).length;
if (unreconciled) console.warn(`MilkGraph: ${unreconciled} of ${chains.drawn.length} arrows drawn are to be reconciled (milk:graph reconcile plan)`);

const cheesy = (id: string) => !!nodes[id].cheese || GROUPS[groupOf.get(id) ?? -1]?.name === 'Cheese';
const { world, ownerOf, uncrowded, unlisted } = cheesesOf(nodes, ofProduct, cheesy);
const fame = new Map(S.FamousCheeses.parse(FAMOUS_CHEESES).cheeses.flatMap((c) => (c.id ? [[c.id, c.rank] as const] : [])));
const famous = new Set(fame.keys());
mustAll(famous, (id) => id in nodes, 'famous-cheeses.json names what is no node:');
const membersOf = (type: string) => world.map(([id]) => id).filter((id) => ownerOf(id) === type);
const tables = tablesOf(nodes, membersOf, famous);
const partialSum = new Set<string>();
const productionOf = (id: string): S.Production | undefined => {
	if (nodes[id].production || !nodes[id].table) return nodes[id].production;
	const members = membersOf(id);
	const known = members.filter((x) => nodes[x].production).map((x) => ({ x, f: S.drawnFigure(nodes[x].production!) }));
	if (!known.length) return undefined;
	if (known.length < members.length) partialSum.add(id);
	const links = [...new Map(known.flatMap(({ f }) => ('links' in f.sources ? f.sources.links : [])).map((l) => [l.url, l])).values()];
	const text = `The sum of what ${known.length === members.length ? `all ${members.length}` : `${known.length} of its ${members.length}`} cheeses make: ${known.map(({ x }) => flat(nodes[x].label)).join(', ')}.`;
	return [
		{
			tonnes: known.reduce((t, { f }) => t + f.tonnes, 0),
			year: Math.max(...known.map(({ f }) => f.year ?? 0)) || undefined,
			sources: links.length ? { links, text } : { unsourced: true, text },
		},
	];
};
const productionPage = (id: string): S.ProductionPage | undefined => {
	const all = productionOf(id);
	if (!all) return undefined;
	const f = S.drawnFigure(all);
	return { tonnes: f.tonnes, year: f.year, percent: (f.tonnes / (WORLD_MILK * 1e6)) * 100, sources: f.sources, figures: all.length > 1 ? all : undefined, partial: partialSum.has(id) || undefined };
};

const { panelled, unsure, axesOf, UNSURE_SAID } = panelsOf(nodes);

const marked = (n: Node) => (n.beasts && n.beasts.join() !== 'cow' ? n.beasts : undefined);
export const herd = S.Beast.options.filter((b) => b === 'cow' || all.some(([, n]) => marked(n)?.includes(b)));

const exampleFile = (name: string) =>
	`ex-${name
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '')}`;

const exampleOf = (id: string) => {
	const n = nodes[id];
	const cheese = n.family !== undefined;
	return {
		label: n.label,
		image: n.picture && picturePage(exampleFile(n.label), n.picture),
		about: n.about ?? (cheese ? cheeseAbout(n) : undefined),
		wikipedia: n.wikipedia,
		regions: n.regions?.slice(0, S.MOST_COUNTRIES),
		aka: n.aka,
		beasts: marked(n),
		axes: tables.axesOf.get(id) ?? axesOf.get(id),
		standing: tables.standing.get(id) ?? (famous.has(id) ? ('famous' as const) : undefined),
		fame: fame.get(id),
		protected: n.protected,
		cooked: n.cooked,
		composition: n.composition,
		facts: [...(cheese ? cheeseFacts(n) : []), ...(n.facts ?? []).map(({ k, v }) => ({ k, v }))],
		raw: n.raw,
		live: n.live,
		sources: n.sources && JSON.stringify(n.sources) !== JSON.stringify(n.about?.sources) ? n.sources : undefined,
		unsure: unsure.has(id) || tables.unsure.has(id) ? UNSURE_SAID : undefined,
		step: wayIn(id)?.step,
		how: wayIn(id) && told(wayIn(id)!),
		example: true as const,
		niche: 2 as const,
	};
};
const drawnOf = (examples: string[]) => examples.filter((x) => !nodes[x].hidden);
const leaves = products.flatMap(([kind, { examples = [] }]) =>
	(tables.shown.get(kind) ?? [...drawnOf(examples), ...uncrowded.filter((id) => ownerOf(id) === kind)]).map((id, rank) => ({
		...exampleOf(id),
		id,
		kind,
		rank,
		group: groupOf.get(kind) ?? -1,
	})),
);
const examples = leaves;

export const graph = S.Payload.parse({
	light: LIGHT,
	groups: GROUPS.map(({ name }) => ({ name })),
	splits,
	firms: S.Firm.options,
	nodes: [
		...products.map(([id, { label, scale, at, below, link, aka = [], examples: named = [], niche }]) => {
			const own = nodes[link ?? id];
			return {
				id,
				label,
				aka,
				offTable: [...(tables.hidden.get(id) ?? unlisted(id)), ...(nodes[id].examples ?? []).filter((x) => nodes[x].hidden)].flatMap((x) => [flat(nodes[x].label), ...(nodes[x].aka ?? [])]),
				image: own.picture && picturePage(link ?? id, own.picture),
				everyone: tables.shown.has(id)
					? [...tables.shown.get(id)!, ...tables.hidden.get(id)!].map((x) => {
							const { label, aka, image, fame, standing, wikipedia, about, regions, beasts } = exampleOf(x);
							return { id: x, label: flat(label), aka, image, fame, standing, wikipedia, about, regions, beasts };
						})
					: undefined,
				about: own.about,
				wikipedia: own.wikipedia,
				regions: own.regions,
				how: wayIn(id) && told(wayIn(id)!),
				groups: drawnWay.get(id)?.groups,
				named: named.map((x) => nodes[x].label),
				step: wayIn(id)?.step,
				scale,
				at,
				panel: tables.pages.has(id) || panelled(id) || undefined,
				table: tables.pages.get(id),
				below,
				link,
				beasts: marked(own),
				composition: own.composition,
				facts: own.facts?.map(({ k, v }) => ({ k, v })),
				raw: own.raw,
				live: own.live,
				group: groupOf.get(id) ?? -1,
				niche: niche ?? 2,
				production: productionPage(id),
			};
		}),
		...examples.map(({ kind, ...x }) => x),
	],
	links: [
		...products.filter(([id]) => fromOf(id) !== undefined).map(([target]) => ({ source: fromOf(target)!, target, weight: nodes[target].light ? LIGHT : 1 })),
		...examples.map(({ id, kind }) => ({ source: kind, target: id, weight: 1 })),
	],
	animals: herdOf(loadAnimals()),
});
