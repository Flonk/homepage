import { ROOT, type Node, type Graph } from '../client/base';
import type { ProductTree } from './types';
import { group } from './util';

const setDistancesFromMilk = ({ nodes, links, light }: Graph) => {
	const roots = nodes.filter((n) => n.id !== ROOT && !links.some((l) => l.target === n.id));
	const dist = new Map<string, number>([[ROOT, 0], ...roots.map((n) => [n.id, light] as [string, number])]);
	for (let changed = true; changed; ) {
		changed = false;
		for (const { source, target, weight } of links) {
			const via = (dist.get(source) ?? Infinity) + weight;
			if (via < (dist.get(target) ?? Infinity)) {
				dist.set(target, via);
				changed = true;
			}
		}
	}
	const deepest = Math.max(...dist.values());
	for (const n of nodes) n.dist = dist.get(n.id) ?? deepest + 1;
};

const branchPoint = (id: string, parent: Node, like: Node): Node => ({
	id,
	label: '',
	group: like.group,
	niche: 0,
	hub: true,
	dist: parent.dist + 0.3,
	x: 0,
	y: 0,
	w: 0,
	h: 0,
});

export const buildProductTree = (data: Graph): ProductTree => {
	setDistancesFromMilk(data);
	const splitHows = new Map(data.splits.flatMap(({ how, ids }) => ids.map((id) => [id, how] as const)));
	const stepTitles = (n: Node) => {
		const split = splitHows.get(n.id);
		const groups = (n.groups ?? []).map((g) => `group:${g}`);
		return [...groups, ...[...(split?.holds ?? []), ...(n.how?.holds ?? [])].map((h) => `${h.title} · ${h.said}`)];
	};
	const sharedStepPrefix = (nodes: Node[]) => {
		const first = stepTitles(nodes[0]);
		const end = first.findIndex((t, i) => nodes.some((n) => stepTitles(n)[i] !== t));
		return end < 0 ? first : first.slice(0, end);
	};
	const products = data.nodes;
	const byId = new Map(products.map((n) => [n.id, n]));
	const root = byId.get(ROOT)!;
	const parent = new Map<Node, Node>();
	for (const { source, target } of data.links) parent.set(byId.get(target)!, byId.get(source)!);
	for (const n of products) if (n !== root && !parent.has(n)) parent.set(n, root);
	const splitKeyOf = new Map(data.splits.flatMap(({ from, ids }) => ids.map((id) => [id, `${from}:${ids}`])));
	const splitByKey = new Map(data.splits.map((s) => [`${s.from}:${s.ids}`, s]));

	const branchPoints: Node[] = [];
	const groupBySharedSteps = (p: Node, units: Node[][], step: number) => {
		const byStep = new Map<string, Node[][]>();
		for (const u of units) {
			const key = sharedStepPrefix(u)[step];
			if (key !== undefined) group(byStep, key, u);
		}
		for (const [key, alike] of byStep) {
			if (alike.length < 2) continue;
			let under = p;
			if (alike.length < units.length) {
				under = branchPoint(`bunch:${p.id}:${step}:${key}`, p, alike[0][0]);
				branchPoints.push(under);
				parent.set(under, p);
				for (const k of alike.flat()) parent.set(k, under);
			}
			groupBySharedSteps(under, alike, step + 1);
		}
	};
	const siblings = new Map<Node, Node[]>();
	for (const [n, p] of parent) if (!n.example && !(p.scale && n.at != null)) group(siblings, p, n);
	const madeTogether: Node[][] = [];
	for (const [p, kids] of siblings) {
		const units = new Map<string, Node[]>();
		for (const k of kids) group(units, splitKeyOf.get(k.id) ?? k.id, k);
		groupBySharedSteps(p, [...units.values()].filter((u) => !u.some((k) => k.table)), 0);
		madeTogether.push(...[...units.values()].filter((u) => u.length > 1));
	}
	for (const made of madeTogether) {
		const p = parent.get(made[0])!;
		const key = splitKeyOf.get(made[0].id)!;
		const { step, how } = splitByKey.get(key)!;
		const split: Node = { ...branchPoint(`split:${key}`, p, made[0]), step, how };
		branchPoints.push(split);
		parent.set(split, p);
		for (const k of made) parent.set(k, split);
	}
	const nodes = [...products, ...branchPoints];

	const children = new Map<Node, Node[]>();
	for (const [n, p] of parent) group(children, p, n);
	const childrenOf = (n: Node) => children.get(n) ?? [];
	const productChildrenOf = (n: Node) => childrenOf(n).filter((k) => !k.example);
	const isOrLeadsTo = (n: Node, id: string): boolean => n.id === id || (!!n.hub && childrenOf(n).some((k) => isOrLeadsTo(k, id)));
	for (const kids of children.values())
		kids.sort(
			(a, b) =>
				Number(!!a.example) - Number(!!b.example) ||
				(a.example && b.example ? a.rank! - b.rank! : 0) ||
				a.group - b.group ||
				a.niche - b.niche ||
				a.dist - b.dist ||
				a.label.localeCompare(b.label),
		);

	return { root, nodes, byId, parent, children, childrenOf, productChildrenOf, isOrLeadsTo, splitKeyOf, sharedStepPrefix };
};
