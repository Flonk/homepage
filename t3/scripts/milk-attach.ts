import fs from 'node:fs';
import path from 'node:path';

const GRAPH = path.resolve('src/content/series/milk/data');
const WRITE = path.join(GRAPH, 'research', 'write');
const MOVED: Record<string, string> = { cafeAuLait: 'milkCoffee' };

type Example = { item: string; id: string; parent?: string; family?: string };
const units: { kind: string; items: Example[] }[] = JSON.parse(fs.readFileSync(path.join(WRITE, 'units.json'), 'utf8'));
const countries = new Set<string>(JSON.parse(fs.readFileSync(path.join(WRITE, 'countries.json'), 'utf8')));
const file = (id: string) => path.join(GRAPH, 'nodes', `${id}.json`);
const read = (id: string) => JSON.parse(fs.readFileSync(file(id), 'utf8'));
const write = (id: string, node: object) => fs.writeFileSync(file(id), JSON.stringify(node, null, '\t') + '\n');

const missing: string[] = [];
const attached = new Map<string, string[]>();
let dropped = 0;
for (const { item, id, parent } of units.filter((u) => u.kind === 'example').flatMap((u) => u.items)) {
	if (!fs.existsSync(file(id))) {
		missing.push(`${item} ${id}`);
		continue;
	}
	const node = read(id);
	if (node.regions) {
		const kept = node.regions.filter((c: string) => countries.has(c));
		dropped += node.regions.length - kept.length;
		if (kept.length) node.regions = kept;
		else delete node.regions;
		write(id, node);
	}
	if (parent) {
		const to = MOVED[parent] ?? parent;
		attached.set(to, [...(attached.get(to) ?? []), id]);
	}
}
const products = fs.readdirSync(path.join(GRAPH, 'nodes')).map((f) => f.replace(/\.json$/, ''));
const productOf = (id: string): string | undefined => {
	const node = read(id);
	if (node.link) return productOf(node.link);
	if (node.at !== undefined) {
		const way = fs.readdirSync(path.join(GRAPH, 'processes')).find((f) => f.endsWith(`--${id}.json`));
		return way && productOf(JSON.parse(fs.readFileSync(path.join(GRAPH, 'processes', way), 'utf8')).from[0]);
	}
	return node.example ? products.find((p) => !read(p).example && read(p).examples?.includes(id)) : id;
};
for (const [named, ids] of attached) {
	const parent = productOf(named);
	if (!parent) {
		console.log(`no product holds ${named}, which ${ids.join(', ')} were to be under`);
		continue;
	}
	const node = read(parent);
	const had = new Set<string>(node.examples ?? []);
	const added = ids.filter((id) => !had.has(id));
	if (!added.length) continue;
	node.examples = [...(node.examples ?? []), ...added];
	write(parent, node);
}
console.log(`${[...attached.values()].flat().length} examples under ${attached.size} products; ${dropped} countries not on the map dropped`);
if (missing.length) console.log(`not written (${missing.length}): ${missing.join(', ')}`);
