import fs from 'node:fs';
import path from 'node:path';

const roots = process.argv.slice(2);
if (!roots.length) roots.push('src/content/series/colour');

const ALLOWED = [
	{ rank: 1, test: /^\(aspect-ratio < 1\)$/ },
	{ rank: 2, test: /^\(width <= 30rem\)$/ },
	{ rank: 3, test: /^\(width <= 30rem\) and \(aspect-ratio < 1\)$/ },
	{ rank: 4, test: /^(\(\(aspect-ratio >= 3\/2\) and \(height < 15rem\)\) or style\(--fit: ultrawide\)|\(aspect-ratio <= 1\/3\) or style\(--fit: ultratall\))$/ },
];

const files = [];
const walk = (dir) => {
	for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
		const p = path.join(dir, e.name);
		if (e.isDirectory()) walk(p);
		else if (/\.(astro|css)$/.test(e.name)) files.push(p);
	}
};
roots.forEach((r) => (fs.statSync(r).isDirectory() ? walk(r) : files.push(r)));

const problems = [];
for (const file of files) {
	const text = fs.readFileSync(file, 'utf8');
	let last = 0;
	for (const m of text.matchAll(/@container\s+viz\s+([^{]+)\{/g)) {
		const query = m[1].trim().replace(/\s+/g, ' ').replace(/\s*\/\s*/g, '/');
		const line = text.slice(0, m.index).split('\n').length;
		const rule = ALLOWED.find((a) => a.test.test(query));
		if (!rule) {
			problems.push(`${file}:${line}  non-standard: @container viz ${query}`);
			continue;
		}
		if (rule.rank < last) problems.push(`${file}:${line}  out of order: @container viz ${query}`);
		last = Math.max(last, rule.rank);
	}
}

if (problems.length) {
	console.log(problems.join('\n'));
	console.log(`\n${problems.length} problem${problems.length === 1 ? '' : 's'}. Allowed, in this order: (aspect-ratio < 1), then (width <= 30rem), then (width <= 30rem) and (aspect-ratio < 1), then ((aspect-ratio >= 3/2) and (height < 15rem)) or style(--fit: ultrawide) | (aspect-ratio <= 1/3) or style(--fit: ultratall).`);
	process.exit(1);
}
console.log(`viz container queries ok (${files.length} files)`);
