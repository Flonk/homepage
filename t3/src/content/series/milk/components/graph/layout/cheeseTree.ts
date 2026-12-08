export const DISC = 'cheeseDisc';

type Level = { id: string; label: string; step?: string; under: string };

const COAGULATIONS: Level[] = [
	{ id: 'rennetCurd', label: 'Rennet curd', step: 'rennet, cut, drain', under: DISC },
	{ id: 'lacticCheese', label: 'Lactic-set cheese', step: 'soured slowly, ladled', under: DISC },
	{ id: 'plantCheese', label: 'Plant-set cheese', step: 'set with thistle or fig', under: DISC },
	{ id: 'processed', label: 'Processed cheese', step: 'melted with salts', under: DISC },
];

const MAKES: Level[] = [
	{ id: 'make:fresh', label: 'Eaten fresh', step: 'eaten within days', under: 'rennetCurd' },
	{ id: 'make:stretched', label: 'Stretched', step: 'stretched in hot water', under: 'rennetCurd' },
	{ id: 'make:brined', label: 'Brined or in skin', step: 'kept in brine', under: 'rennetCurd' },
	{ id: 'make:surface', label: 'Soft & surface-ripened', step: 'unpressed, ripened by moulds', under: 'rennetCurd' },
	{ id: 'make:pressed', label: 'Pressed', step: 'pressed', under: 'rennetCurd' },
	{ id: 'make:cooked', label: 'Pressed & cooked', step: 'curd cooked, pressed', under: 'rennetCurd' },
];

const FAMILIES: [string, string, string?][] = [
	['freshCheese', 'rennetCurd'],
	['grilling', 'rennetCurd', 'firm, fried'],
	['lumpCheese', 'rennetCurd', 'drained in cloth'],
	['pastaFilata', 'rennetCurd'],
	['steamedCheese', 'rennetCurd', 'steamed, smoked'],
	['brined', 'rennetCurd'],
	['tulum', 'rennetCurd', 'packed in a skin'],
	['bloomy', 'rennetCurd', 'white mould'],
	['washed', 'rennetCurd', 'rind washed'],
	['blue', 'rennetCurd', 'pierced, blue mould'],
	['soft', 'rennetCurd'],
	['insect', 'rennetCurd', 'ripened by mites'],
	['semiHard', 'rennetCurd'],
	['hard', 'rennetCurd'],
	['washedCurd', 'rennetCurd', 'curd washed'],
	['cheddared', 'rennetCurd', 'cheddared'],
	['alpine', 'rennetCurd', 'cooked 50–56 °C'],
	['extraHard', 'rennetCurd', 'aged for years'],
];

export const FAMILY_IDS = new Set(FAMILIES.map(([id]) => id));
const LEVELS = new Map([...COAGULATIONS, ...MAKES].map((l) => [l.id, l]));
const FAMILY = new Map(FAMILIES.map(([id, make, step]) => [id, { make, step }]));
const ORDER = new Map([DISC, ...COAGULATIONS.map((c) => c.id), ...MAKES.map((m) => m.id), ...FAMILIES.map(([id]) => id)].map((id, i) => [id, i]));

export type DiscEntry = { id: string; label?: string; step?: string };
export interface CheeseTree {
	ids: string[];
	parent: Map<string, string>;
	children: Map<string, string[]>;
	made: Map<string, DiscEntry>;
	stepOf(id: string): string | undefined;
	chainOf(id: string): string[];
}

export const cheeseTree = (has: (id: string) => boolean, parentOf: (id: string) => string | undefined, kidsOf: (id: string) => string[]): CheeseTree => {
	const coag = new Set(COAGULATIONS.map((c) => c.id).filter(has));
	const parent = new Map<string, string>();
	const made = new Map<string, DiscEntry>([[DISC, { id: DISC, label: 'CURD' }]]);
	const level = (id: string): string => {
		if (has(id)) return id;
		const l = LEVELS.get(id)!;
		if (!made.has(id)) made.set(id, { id, label: l.label, step: l.step });
		if (!parent.has(id)) parent.set(id, level(l.under));
		return id;
	};
	const discParent = (id: string): string | undefined => {
		if (coag.has(id)) return DISC;
		const p = parentOf(id);
		if (p === undefined) return undefined;
		const make = FAMILY.get(id)?.make;
		if (make && coag.has(p)) return level(make);
		return p;
	};
	const seen = new Set<string>();
	const walk = (id: string) => {
		if (seen.has(id)) return;
		seen.add(id);
		for (const k of kidsOf(id)) {
			if (coag.has(k)) continue;
			parent.set(k, discParent(k)!);
			walk(k);
		}
	};
	for (const c of coag) {
		parent.set(c, DISC);
		walk(c);
	}
	const children = new Map<string, string[]>();
	for (const [k, p] of parent) children.set(p, [...(children.get(p) ?? []), k]);
	const rank = (id: string) => ORDER.get(id) ?? ORDER.size;
	for (const ks of children.values()) ks.sort((a, b) => rank(a) - rank(b));
	const ids: string[] = [];
	const order = (id: string) => {
		ids.push(id);
		for (const k of children.get(id) ?? []) order(k);
	};
	order(DISC);
	const chainOf = (id: string): string[] => {
		const out = [id];
		for (let p = parent.get(id) ?? (FAMILY.has(id) ? level(FAMILY.get(id)!.make) : undefined); p; p = parent.get(p)) out.push(p);
		return out;
	};
	return {
		ids,
		parent,
		children,
		made,
		stepOf: (id) => LEVELS.get(id)?.step ?? FAMILY.get(id)?.step,
		chainOf,
	};
};
