export type Pt = [number, number];
export type Card = { w: number; a: number; b: number };
export type CombNode = { id: string; w: number; h: number; lw: number; tick: number; hub?: boolean; example?: boolean; card?: Card; children: CombNode[] };
export type Box = { k: 'pill' | 'chip' | 'dot' | 'card' | 'tray'; x: number; y: number; w: number; h: number; nid: string; a?: number; hb?: number; fr?: number };
export type Route = { p: Pt[]; open: boolean };
export type Blk = { name: string; w: number; h: number; ey: number; port: Pt; boxes: Box[]; routes: Map<string, Route>; big: boolean; mis: number; sp: number };

const H = 40;
const RG = 0.45 * H;
const BG = 0.9 * H;
const CG = 6;
const PAD = 0.4 * H;
const GUT = 0.6 * H;
const SLOT = 1.3;
const NOPE: Pt = [0, 0];

const sig = (b: Blk) => b.boxes.map((x) => `${x.k}${x.x | 0},${x.y | 0},${x.w | 0},${x.h | 0}`).join('|');
const by = (p: Pt[], dx: number, dy: number) => p.map(([x, y]): Pt => [x + dx, y + dy]);
const clean = (ps: Pt[]) => {
	const out: Pt[] = [];
	for (const q of ps) {
		const last = out.at(-1);
		if (last && Math.hypot(q[0] - last[0], q[1] - last[1]) < 0.01) continue;
		const prev = out.at(-2);
		if (prev && last && Math.abs((last[0] - prev[0]) * (q[1] - last[1]) - (last[1] - prev[1]) * (q[0] - last[0])) < 1e-6) out.pop();
		out.push(q);
	}
	return out;
};
const mk = (name: string, boxes: Box[], ey: number, big = false): Blk => ({ name, w: 0, h: 0, ey, port: NOPE, boxes, routes: new Map(), big, mis: 0, sp: 0 });
const fit = (b: Blk): Blk => {
	const dy = -Math.min(0, ...b.boxes.map((x) => x.y));
	if (dy) {
		b.boxes.forEach((x) => (x.y += dy));
		for (const r of b.routes.values()) r.p = by(r.p, 0, dy);
		b.ey += dy;
		b.port = [b.port[0], b.port[1] + dy];
	}
	b.w = Math.max(...b.boxes.map((x) => x.x + x.w), ...[...b.routes.values()].flatMap((r) => r.p.map((p) => p[0])));
	b.h = Math.max(...b.boxes.map((x) => x.y + x.h), ...[...b.routes.values()].flatMap((r) => r.p.map((p) => p[1])));
	return b;
};
const put = (into: Blk, b: Blk, dx: number, dy: number) => into.boxes.push(...b.boxes.map((x) => ({ ...x, x: x.x + dx, y: x.y + dy })));
const pill = (n: CombNode, k: 'pill' | 'chip' = 'pill'): Box => ({ k, x: 0, y: 0, w: n.w, h: n.h, nid: n.id });
const leaf = (n: CombNode) => fit(mk('leaf', [pill(n)], n.h / 2));

const trayOk = (n: CombNode, min = 3) => !n.hub && n.children.length >= min && n.children.every((c) => c.example && !c.children.length && !c.card);
const ord = (c: CombNode) => (!c.children.length ? 0 : trayOk(c) ? 4 : 6) + (c.card ? 1 : 0);

let uid = 0;
const tray = (n: CombNode, k: number): Blk => {
	const cs = n.children.map((c) => pill(c, 'chip'));
	const rows = Math.ceil(cs.length / k);
	const cols = Math.ceil(cs.length / rows);
	const cw = Array.from({ length: cols }, (_, j) => Math.max(...cs.slice(j * rows, (j + 1) * rows).map((c) => c.w)));
	const rh = Array.from({ length: rows }, (_, i) => Math.max(...cs.filter((_, q) => q % rows === i).map((c) => c.h)));
	const hb = n.h + 8;
	const w = Math.max(n.w + 12, 2 * PAD + cw.reduce((a, b) => a + b, 0) + GUT * (cols - 1));
	const h = hb + PAD + rh.reduce((a, b) => a + b, 0) + RG * (rows - 1) + PAD;
	const id = ++uid;
	const boxes: Box[] = [{ k: 'tray', x: 0, y: 0, w, h, nid: n.id, hb, fr: id }, { ...pill(n), x: 0, y: 4 }];
	cs.forEach((c, q) => {
		const j = Math.floor(q / rows);
		const i = q % rows;
		boxes.push({ ...c, x: PAD + cw.slice(0, j).reduce((a, b) => a + b, 0) + GUT * j, y: hb + PAD + rh.slice(0, i).reduce((a, b) => a + b, 0) + RG * i, w: cw[j], fr: id });
	});
	return fit(mk(`tray${cols}`, boxes, 4 + n.h / 2, true));
};

const area = (b: Blk) => b.w * b.h;
const dom = (a: Blk, b: Blk) => a.w <= b.w && a.h <= b.h && (a.w < b.w || a.h < b.h);
const pareto = (bs: Blk[]) => {
	const seen = new Set<string>();
	const u = bs.filter((b) => (seen.has(sig(b)) ? false : (seen.add(sig(b)), true)));
	return u.filter((b) => !u.some((o) => dom(o, b))).sort((a, b) => a.w - b.w).slice(0, 4);
};
const bal = (b: Blk) => area(b) * (1 + Math.abs(Math.log(b.w / b.h / 1.4)));
const pick = (ms: Blk[], pol: string) => [...ms].sort((a, b) => (pol === 'n' ? a.w - b.w || a.h - b.h : pol === 's' ? a.h - b.h || a.w - b.w : bal(a) - bal(b)))[0];

const menus = new Map<CombNode, Blk[]>();
const menu = (n: CombNode): Blk[] => {
	const done = menus.get(n);
	if (done) return done;
	const out = !n.children.length ? [leaf(n)] : trayOk(n) ? pareto([1, 2, 3, 4].filter((k) => k <= n.children.length).map((k) => tray(n, k))) : pareto(combs(n));
	menus.set(n, out);
	return out;
};

const comb = (n: CombNode, pol: string, mode: string, br: boolean): Blk => {
	const dot = !!n.hub;
	const rb = dot ? null : pill(n);
	const ks = n.children.map((c, i) => ({ c, i })).sort((a, b) => ord(a.c) - ord(b.c) || a.i - b.i).map((o) => o.c);
	const its = ks.map((c) => ({ c, b: pick(menu(c), pol), cd: c.card ?? null }));
	const wm = Math.max(...its.map((i) => i.c.lw));
	const need = (i: { c: CombNode; cd: Card | null }) => Math.max(i.c.tick, i.cd ? 2 * CG + i.cd.w : 0);
	const uni = Math.max(...its.map(need));
	const sx = dot ? Math.max(4, wm / 2) : br ? rb!.w + Math.max(10, wm / 2 + 6) : Math.max(12, wm / 2 + 6);
	const out = mk('', [], 0);
	const ys: number[] = [];
	const tails: { c: CombNode; cy: number; x: number; yy: number; b: Blk }[] = [];
	let y = dot || br ? 0 : rb!.h + RG;
	let prev = false;
	its.forEach((it, i) => {
		const { c, b, cd } = it;
		if (i) y += b.big || prev ? BG : RG;
		prev = b.big;
		const yy = y + (cd ? Math.max(0, cd.a - b.ey) : 0);
		const cy = yy + b.ey;
		const x = sx + (mode === 'u' ? uni : need(it));
		if (cd) out.boxes.push({ k: 'card', x: sx + (x - sx - cd.w) / 2, y: cy - cd.a, w: cd.w, h: cd.a + cd.b, nid: c.id, a: cd.a });
		put(out, b, x, yy);
		out.mis += b.mis;
		out.sp += b.sp;
		ys.push(cy);
		tails.push({ c, cy, x, yy, b });
		y = Math.max(yy + b.h, cd ? cy + cd.b : 0);
	});
	const mid = (ys[0] + ys[ys.length - 1]) / 2;
	const s0 = dot || br ? ys[0] : rb!.h;
	out.sp += ys[ys.length - 1] - s0;
	const port: Pt = dot ? [sx, ys[0]] : br ? [rb!.w - 2, mid] : [sx, rb!.h - 2];
	const own = new Map<string, Pt[]>();
	const deep = new Map<string, Route>();
	for (const { c, cy, x, yy, b } of tails) {
		const end: Pt = [c.hub ? x + b.port[0] : x, cy];
		const path = clean(br ? [port, [sx, mid], [sx, cy], end] : [port, [sx, cy], end]);
		own.set(c.id, path);
		for (const [id, r] of b.routes) {
			const p = by(r.p, x, yy);
			if (r.open) own.set(id, clean([...path, ...p]));
			else deep.set(id, { p, open: false });
		}
	}
	for (const [id, p] of own) out.routes.set(id, { p, open: dot });
	for (const [id, r] of deep) out.routes.set(id, r);
	out.port = port;
	if (br) {
		out.boxes.push({ ...rb!, y: mid - rb!.h / 2 });
		out.ey = mid;
	} else if (dot) {
		out.boxes.push({ k: 'dot', x: 0, y: ys[0] - 4, w: 2 * sx, h: 8, nid: n.id });
		out.ey = ys[0];
	} else {
		out.boxes.push(rb!);
		out.ey = rb!.h / 2;
	}
	out.name = `${br ? 'bracket' : 'comb'}-${pol}${mode}`;
	return fit(out);
};
const combs = (n: CombNode) => ['n', 's', 'b'].flatMap((p) => ['r', 'u'].map((m) => comb(n, p, m, false)));

const used = (b: Blk) => b.boxes.reduce((a, x) => a + (x.k === 'tray' ? x.w * (x.hb ?? 0) : x.w * x.h), 0);
const score = (b: Blk) => 1 / (used(b) / area(b)) + 1.4 * Math.abs(Math.log(b.w / b.h / SLOT)) + (0.1 * b.sp) / H / 10 + 0.3 * b.mis;

export const combVariants = (n: CombNode): Blk[] => {
	menus.clear();
	const raw = [...combs(n), ...(n.hub ? [] : ['n', 's', 'b'].flatMap((p) => ['r', 'u'].map((m) => comb(n, p, m, true)))), ...(trayOk(n, 2) ? [1, 2, 3, 4].filter((k) => k <= n.children.length).map((k) => tray(n, k)) : [])];
	const seen = new Set<string>();
	return raw.filter((b) => (seen.has(sig(b)) ? false : (seen.add(sig(b)), true))).map((b) => ({ b, s: score(b) })).sort((a, b) => a.s - b.s).map((o) => o.b);
};
export const combLayout = (n: CombNode): Blk => combVariants(n)[0];
