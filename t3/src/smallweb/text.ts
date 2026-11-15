import type { List, Nodes, Parents, PhrasingContent, RootContent, Table } from 'mdast';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkMdx from 'remark-mdx';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

export const WIDTH = 72;

const pad = (n: number) => String(n).padStart(2, '0');

export const ymd = (d: Date | number) => {
	const t = new Date(d);
	return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
};

type Jsx = {
	name: string | null;
	attributes: { type: string; name?: string; value?: unknown }[];
	children: RootContent[];
};

type Ctx = {
	md: boolean;
	gmi: boolean;
	pending: string[];
	base: string;
	links: string[];
	definitions: Map<string, string>;
	rewrite?: (url: string) => string | undefined;
};

const parse = (source: string, mdx: boolean) => {
	const p = unified().use(remarkParse).use(remarkGfm).use(remarkMath);
	return (mdx ? p.use(remarkMdx) : p).parse(source);
};

const literal = (code: string) => {
	const m = code.trim().match(/^(['"`])([\s\S]*)\1$/);
	if (!m) return '';
	try {
		return String(new Function(`return ${code.trim()}`)());
	} catch {
		return m[2];
	}
};

const attr = (node: Jsx, name: string) => {
	const a = node.attributes.find((x) => x.type === 'mdxJsxAttribute' && x.name === name);
	if (!a) return undefined;
	if (typeof a.value === 'string') return a.value;
	const expr = (a.value as { value?: string } | null)?.value ?? '';
	return literal(expr) || expr;
};

const absolute = (url: string, base: string) => {
	try {
		return new URL(url, base).href;
	} catch {
		return url;
	}
};

function linked(text: string, url: string, ctx: Ctx) {
	if (ctx.gmi) return gemlink(text, target(url, ctx), ctx);
	return ctx.md ? `[${text}](${target(url, ctx)})` : `${text} [${cite(url, ctx)}]`;
}

function gemlink(text: string, url: string, ctx: Ctx) {
	const line = `=> ${url} ${text.replace(/\s+/g, ' ').trim()}`.trimEnd();
	if (!ctx.pending.includes(line)) ctx.pending.push(line);
	return text;
}

function target(url: string, ctx: Ctx) {
	const href = absolute(url, ctx.base);
	return ctx.rewrite?.(href) ?? href;
}

const picture = (alt: string | null | undefined, url: string | undefined, ctx: Ctx) =>
	ctx.gmi && url && /^https?:/.test(url)
		? (gemlink(alt || 'image', url, ctx), '')
		: ctx.md && url && /^https?:/.test(url) ? `![${alt ?? ''}](${url})` : `[image${alt ? `: ${alt}` : ''}]`;

function cite(url: string, ctx: Ctx) {
	const href = target(url, ctx);
	const at = ctx.links.indexOf(href);
	if (at >= 0) return at + 1;
	ctx.links.push(href);
	return ctx.links.length;
}

function inline(nodes: PhrasingContent[] | RootContent[], ctx: Ctx): string {
	return nodes.map((n) => phrase(n as Nodes, ctx)).join('');
}

function phrase(node: Nodes, ctx: Ctx): string {
	switch (node.type) {
		case 'text':
			return node.value.replace(/[ \t]*\n[ \t]*/g, ' ');
		case 'emphasis':
			return `*${inline(node.children, ctx)}*`;
		case 'strong':
			return `**${inline(node.children, ctx)}**`;
		case 'delete':
			return `~~${inline(node.children, ctx)}~~`;
		case 'inlineCode':
			return `\`${node.value}\``;
		case 'inlineMath':
			return `$${node.value}$`;
		case 'break':
			return ctx.md && !ctx.gmi ? '\\\n' : '\n';
		case 'link': {
			const text = inline(node.children, ctx);
			if (text === node.url || `mailto:${text}` === node.url) return text;
			return linked(text, node.url, ctx);
		}
		case 'linkReference': {
			const text = inline(node.children, ctx);
			const url = ctx.definitions.get(node.identifier);
			return url ? linked(text, url, ctx) : text;
		}
		case 'image':
			return picture(node.alt, node.url, ctx);
		case 'imageReference':
			return picture(node.alt, ctx.definitions.get(node.identifier), ctx);
		case 'footnoteReference':
			return `[^${node.label ?? node.identifier}]`;
		case 'html':
			return node.value.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, '');
		case 'mdxTextExpression':
			return literal(node.value);
		case 'mdxJsxTextElement':
			return inline(node.children, ctx);
		default:
			return 'children' in node ? inline(node.children as RootContent[], ctx) : '';
	}
}

export function wrap(text: string, width: number) {
	return text
		.split('\n')
		.map((line) => {
			const out: string[] = [];
			let cur = '';
			for (const word of line.split(/[ \t]+/).filter(Boolean)) {
				if (cur && cur.length + 1 + word.length > width) {
					out.push(cur);
					cur = word;
				} else cur = cur ? `${cur} ${word}` : word;
			}
			out.push(cur);
			return out.join('\n');
		})
		.join('\n');
}

const indent = (text: string, first: string, rest = ' '.repeat(first.length)) =>
	text
		.split('\n')
		.map((l, i) => (l ? (i ? rest : first) + l : l))
		.join('\n');

function plainTable(rows: string[][]) {
	const cols = Math.max(...rows.map((r) => r.length));
	const widths = Array.from({ length: cols }, (_, i) => Math.max(3, ...rows.map((r) => (r[i] ?? '').length)));
	const line = (r: string[]) => widths.map((w, i) => (r[i] ?? '').padEnd(w)).join(' | ').trimEnd();
	return [line(rows[0]), widths.map((w) => '-'.repeat(w)).join('-+-'), ...rows.slice(1).map(line)];
}

function table(node: Table, ctx: Ctx, width: number) {
	const rows = node.children.map((r) => r.children.map((c) => inline(c.children, ctx).replace(/\s+/g, ' ')));
	if (ctx.gmi) return ['```', ...plainTable(rows), '```'].join('\n');
	if (ctx.md) {
		const row = (r: string[]) => `| ${r.map((c) => c.replace(/\|/g, '\\|')).join(' | ')} |`;
		return [row(rows[0]), row(rows[0].map(() => '---')), ...rows.slice(1).map(row)].join('\n');
	}
	const out = plainTable(rows);
	return out.join('\n').length / out.length > width
		? rows.map((r) => r.join(' | ')).map((l) => wrap(l, width)).join('\n')
		: out.join('\n');
}

function blocks(nodes: RootContent[], ctx: Ctx, width: number): string {
	return nodes
		.map((n) => block(n, ctx, width))
		.filter((s) => s.trim())
		.join('\n\n');
}

function jsx(node: Jsx, ctx: Ctx, width: number): string {
	const name = node.name ?? '';
	if (name === 'SeriesNav') return '';
	if (name === 'Question') {
		const q = attr(node, 'question') ?? '';
		const head = `Question ${attr(node, 'n') ?? ''}:`;
		if (ctx.md) {
			const fence = (attr(node, 'multiline') ?? 'true') === 'true' ? (attr(node, 'lang') ?? 'typescript') : '';
			const question = fence === '' ? `\`${q}\`` : ['```' + fence, q, '```'].join('\n');
			return [`**${head}**`, question, '**Solution:**', blocks(node.children, ctx, width)].join('\n\n');
		}
		const body = blocks(node.children, ctx, width - 4);
		return [head, indent(q, '    '), 'Solution:', indent(body, '    ')].join('\n\n');
	}
	if (node.children.length) return blocks(node.children, ctx, width);
	const src = attr(node, 'src');
	if (src && /^[a-z]/.test(name)) {
		const label = attr(node, 'title') ?? attr(node, 'alt') ?? (name === 'img' ? 'image' : 'embed');
		if (ctx.gmi) return (gemlink(label, absolute(src, ctx.base), ctx), '');
		return wrap(ctx.md ? linked(label, src, ctx) : `[${label}] [${cite(src, ctx)}]`, width);
	}
	if (ctx.md && !ctx.gmi) return `*[interactive figure${name ? ` (${name})` : ''}, see the web version]*`;
	return `[interactive figure${name ? ` (${name})` : ''}, see the web version]`;
}

function block(node: RootContent, ctx: Ctx, width: number): string {
	switch (node.type) {
		case 'heading': {
			const text = inline(node.children, ctx).replace(/\s+/g, ' ');
			return `${'#'.repeat(ctx.gmi ? Math.min(node.depth, 3) : node.depth)} ${text}`;
		}
		case 'paragraph':
			return wrap(inline(node.children, ctx), width);
		case 'code':
			return ['```' + (node.lang ?? ''), node.value, '```'].join('\n');
		case 'math':
			return ctx.gmi ? ['```latex', node.value, '```'].join('\n') : ['$$', node.value, '$$'].join('\n');
		case 'blockquote':
			return indent(blocks(node.children, ctx, width - 2), '> ', '> ').replace(/^$/gm, '>');
		case 'list': {
			if (ctx.gmi) return gemList(node, ctx);
			const start = node.start ?? 1;
			const marks = node.children.map((_, i) => (node.ordered ? `${start + i}. ` : '- '));
			const pad = Math.max(...marks.map((m) => m.length));
			return node.children
				.map((item, i) => {
					const check = item.checked == null ? '' : item.checked ? '[x] ' : '[ ] ';
					const body = blocks(item.children, ctx, width - pad - check.length);
					return indent(check + body, marks[i].padEnd(pad), ' '.repeat(pad));
				})
				.join(node.spread ? '\n\n' : '\n');
		}
		case 'thematicBreak':
			return ctx.md ? '---' : ' '.repeat(width / 2 - 3) + '* * *';
		case 'table':
			return table(node, ctx, width);
		case 'html':
			return wrap(phrase(node, ctx).trim(), width);
		case 'footnoteDefinition':
			return indent(blocks(node.children, ctx, width - 4), `[^${node.label ?? node.identifier}]: `, '    ');
		case 'mdxJsxFlowElement':
			return jsx(node as unknown as Jsx, ctx, width);
		case 'definition':
		case 'yaml':
		case 'mdxjsEsm':
		case 'mdxFlowExpression':
			return '';
		default:
			return 'children' in node ? blocks(node.children as RootContent[], ctx, width) : '';
	}
}

function gemList(node: List, ctx: Ctx): string {
	const start = node.start ?? 1;
	return node.children
		.flatMap((item, i) => {
			const mark = node.ordered ? `${start + i}. ` : '* ';
			const check = item.checked == null ? '' : item.checked ? '[x] ' : '[ ] ';
			const text = item.children.filter((c) => c.type === 'paragraph').map((c) => inline(c.children, ctx).replace(/\n/g, ' '));
			const rest = item.children.filter((c) => c.type !== 'paragraph').map((c) => block(c, ctx, Infinity));
			const line = `${mark}${check}${text.join(' ')}`;
			return [line, ...rest.filter((r) => r.trim())];
		})
		.join('\n');
}

function collectDefinitions(node: Parents, into: Map<string, string>) {
	for (const child of node.children) {
		if (child.type === 'definition') into.set(child.identifier, child.url);
		if ('children' in child) collectDefinitions(child as Parents, into);
	}
}

export type Article = {
	title: string;
	date: Date;
	url: string;
	source: string;
	mdx: boolean;
	rewrite?: (url: string) => string | undefined;
};

const underline = (s: string, ch: string) => `${s}\n${ch.repeat(Math.min(s.length, WIDTH))}`;

type Mode = 'txt' | 'md' | 'gmi';

function render(a: Article, mode: Mode) {
	const md = mode !== 'txt';
	const gmi = mode === 'gmi';
	const tree = parse(a.source, a.mdx);
	const ctx: Ctx = { md, gmi, pending: [], base: a.url, links: [], definitions: new Map(), rewrite: a.rewrite };
	collectDefinitions(tree, ctx.definitions);
	const width = md ? Infinity : WIDTH;
	const body = tree.children
		.map((n) => {
			const text = block(n, ctx, width);
			const links = ctx.pending.splice(0);
			return [text, links.join('\n')].filter((s) => s.trim()).join('\n');
		})
		.filter((s) => s.trim())
		.join('\n\n');
	const date = ymd(a.date);
	const head = gmi
		? [`# ${a.title}`, '', date]
		: md
			? [`# ${a.title}`, '', `*${date}*`]
			: [underline(wrap(a.title, WIDTH), '='), '', date];
	const refs = ctx.links.length ? [underline('Links', '-'), '', ...ctx.links.map((l, i) => `[${i + 1}] ${l}`)] : [];
	return [head.join('\n'), md ? '' : '\n', body, ...(refs.length ? ['', refs.join('\n')] : [])].join('\n') + '\n';
}

export const toText = (a: Article) => render(a, 'txt');

export const toMarkdown = (a: Article) => render(a, 'md');

export const toGemtext = (a: Article) => render(a, 'gmi');
