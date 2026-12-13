export type Term =
	| { k: 'var'; name: string }
	| { k: 'num'; n: number }
	| { k: 'lam'; param: string; body: Term }
	| { k: 'app'; fn: Term; arg: Term };

type Defs = Record<string, Term>;

type Path = ('fn' | 'arg' | 'body')[];

export type Step = { term: Term; redex: Path | null };

const v = (name: string): Term => ({ k: 'var', name });
const lam = (param: string, body: Term): Term => ({ k: 'lam', param, body });
const app = (fn: Term, arg: Term): Term => ({ k: 'app', fn, arg });

export function parse(src: string): Term {
	const tokens = src.match(/[λ\\().]|[A-Za-z_][A-Za-z0-9_']*|\d+/g) ?? [];
	let i = 0;
	const peek = () => tokens[i];
	const next = () => tokens[i++];
	const expect = (t: string) => {
		if (next() !== t) throw new Error(`expected ${t} in ${src}`);
	};

	function term(): Term {
		if (peek() === 'λ' || peek() === '\\') {
			next();
			const params: string[] = [];
			while (peek() !== '.') params.push(next());
			expect('.');
			return params.reduceRight((body, p) => lam(p, body), term());
		}
		let t = atom();
		while (i < tokens.length && peek() !== ')') {
			if (peek() === 'λ' || peek() === '\\') return app(t, term());
			t = app(t, atom());
		}
		return t;
	}

	function atom(): Term {
		const t = next();
		if (t === '(') {
			const inner = term();
			expect(')');
			return inner;
		}
		if (t === undefined) throw new Error(`unexpected end of ${src}`);
		if (/^\d+$/.test(t)) return { k: 'num', n: Number(t) };
		return v(t);
	}

	const result = term();
	if (i < tokens.length) throw new Error(`unexpected ${peek()} in ${src}`);
	return result;
}

function free(t: Term, out = new Set<string>()): Set<string> {
	if (t.k === 'var') out.add(t.name);
	else if (t.k === 'lam') {
		const inner = free(t.body);
		inner.delete(t.param);
		inner.forEach((n) => out.add(n));
	} else if (t.k === 'app') {
		free(t.fn, out);
		free(t.arg, out);
	}
	return out;
}

function fresh(name: string, avoid: Set<string>): string {
	let n = name + "'";
	while (avoid.has(n)) n += "'";
	return n;
}

function subst(t: Term, name: string, by: Term): Term {
	switch (t.k) {
		case 'num':
			return t;
		case 'var':
			return t.name === name ? by : t;
		case 'app':
			return app(subst(t.fn, name, by), subst(t.arg, name, by));
		case 'lam': {
			if (t.param === name) return t;
			const byFree = free(by);
			if (!byFree.has(t.param)) return lam(t.param, subst(t.body, name, by));
			const p = fresh(t.param, new Set([...byFree, ...free(t.body)]));
			return lam(p, subst(subst(t.body, t.param, v(p)), name, by));
		}
	}
}

function delta(t: Term): Term | null {
	if (t.k === 'app' && t.fn.k === 'app' && t.fn.fn.k === 'var' && t.fn.fn.name === 'add') {
		const [a, b] = [t.fn.arg, t.arg];
		if (a.k === 'num' && b.k === 'num') return { k: 'num', n: a.n + b.n };
	}
	return null;
}

export type Order = 'normal' | 'applicative';

function find(t: Term, defs: Defs, order: Order = 'normal'): Path | null {
	if (order === 'applicative') return inner(t, defs);
	if (t.k === 'app') {
		if (t.fn.k === 'lam' || delta(t)) return [];
		if (t.fn.k === 'var' && t.fn.name in defs) return ['fn'];
		const inFn = find(t.fn, defs);
		if (inFn) return ['fn', ...inFn];
		const inArg = find(t.arg, defs);
		if (inArg) return ['arg', ...inArg];
	}
	if (t.k === 'lam') {
		const inBody = find(t.body, defs);
		if (inBody) return ['body', ...inBody];
	}
	return null;
}

function inner(t: Term, defs: Defs): Path | null {
	if (t.k === 'app') {
		if (t.fn.k === 'var' && t.fn.name in defs) return ['fn'];
		const inFn = inner(t.fn, defs);
		if (inFn) return ['fn', ...inFn];
		const inArg = inner(t.arg, defs);
		if (inArg) return ['arg', ...inArg];
		if (t.fn.k === 'lam' || delta(t)) return [];
	}
	if (t.k === 'lam') {
		const inBody = inner(t.body, defs);
		if (inBody) return ['body', ...inBody];
	}
	return null;
}

function at(t: Term, path: Path, f: (t: Term) => Term): Term {
	if (!path.length) return f(t);
	const [head, ...rest] = path;
	if (head === 'body' && t.k === 'lam') return lam(t.param, at(t.body, rest, f));
	if (head === 'fn' && t.k === 'app') return app(at(t.fn, rest, f), t.arg);
	if (head === 'arg' && t.k === 'app') return app(t.fn, at(t.arg, rest, f));
	throw new Error('bad path');
}

function contract(t: Term, defs: Defs): Term {
	if (t.k === 'var' && t.name in defs) return defs[t.name];
	if (t.k === 'app' && t.fn.k === 'lam') return subst(t.fn.body, t.fn.param, t.arg);
	const d = delta(t);
	if (d) return d;
	throw new Error('not a redex');
}

export function reduce(start: Term, definitions: Record<string, string> = {}, limit = 40, order: Order = 'normal'): Step[] {
	const defs: Defs = Object.fromEntries(Object.entries(definitions).map(([k, v]) => [k, parse(v)]));
	const steps: Step[] = [];
	let t = start;
	for (let i = 0; i < limit; i++) {
		const redex = find(t, defs, order);
		steps.push({ term: t, redex });
		if (!redex) return steps;
		t = at(t, redex, (r) => contract(r, defs));
	}
	return steps;
}

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function show(t: Term, mark: Path | null = null): string {
	const wrap = (here: Path | null, s: string) =>
		here && !here.length ? `<mark>${s}</mark>` : s;
	const sub = (here: Path | null, dir: Path[number]) =>
		here && here[0] === dir ? here.slice(1) : null;

	function go(t: Term, here: Path | null): string {
		switch (t.k) {
			case 'var':
				return wrap(here, escape(t.name));
			case 'num':
				return wrap(here, String(t.n));
			case 'lam': {
				const params = [t.param];
				let body = t.body;
				let bodyPath = sub(here, 'body');
				while (body.k === 'lam' && !(bodyPath && !bodyPath.length)) {
					params.push(body.param);
					bodyPath = sub(bodyPath, 'body');
					body = body.body;
				}
				return wrap(here, `λ${params.map(escape).join(' ')}. ${go(body, bodyPath)}`);
			}
			case 'app': {
				const fn = go(t.fn, sub(here, 'fn'));
				const arg = go(t.arg, sub(here, 'arg'));
				const f = t.fn.k === 'lam' ? `(${fn})` : fn;
				const a = t.arg.k === 'app' || t.arg.k === 'lam' ? `(${arg})` : arg;
				return wrap(here, `${f} ${a}`);
			}
		}
	}

	return go(t, mark);
}
