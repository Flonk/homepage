import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:net';
import { join, normalize, resolve } from 'node:path';

const root = resolve('dist/gopher');
const host = process.env.GOPHER_HOST ?? 'localhost';
const port = Number(process.env.GOPHER_PORT ?? 7070);

if (!existsSync(join(root, 'gophermap'))) {
	console.error(`${root}/gophermap is missing; run npm run build first`);
	process.exit(1);
}

const crlf = (lines: string[]) => lines.map((l) => `${l}\r\n`).join('') + '.\r\n';

const menu = (file: string) =>
	crlf(
		readFileSync(file, 'utf8')
			.replace(/\n$/, '')
			.split('\n')
			.map((line) => {
				if (!line.includes('\t')) return `i${line}\t\t${host}\t${port}`;
				const [display, sel, h = host, p = String(port)] = line.split('\t');
				return [display, sel, h, p].join('\t');
			}),
	);

const text = (file: string) =>
	crlf(
		readFileSync(file, 'utf8')
			.replace(/\n$/, '')
			.split('\n')
			.map((l) => (l.startsWith('.') ? `.${l}` : l)),
	);

function answer(raw: string) {
	const sel = raw.split('\t')[0].trim();
	const path = resolve(root, `.${normalize(`/${sel}`)}`);
	if (path.startsWith(root) && existsSync(path)) {
		if (statSync(path).isDirectory()) {
			const map = join(path, 'gophermap');
			if (existsSync(map)) return menu(map);
		} else return text(path);
	}
	return crlf([`3Not found: ${sel}\t\t${host}\t${port}`]);
}

createServer((socket) => {
	let buf = '';
	socket.setTimeout(10_000, () => socket.destroy());
	socket.on('data', (chunk) => {
		buf += chunk.toString('utf8');
		const end = buf.indexOf('\n');
		if (end < 0) return;
		const sel = buf.slice(0, end).replace(/\r$/, '');
		console.log(`${socket.remoteAddress} ${JSON.stringify(sel)}`);
		socket.end(answer(sel));
	});
	socket.on('error', () => socket.destroy());
}).listen(port, () => console.log(`gopher://${host}:${port}/ serving ${root}`));
