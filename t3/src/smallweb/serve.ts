import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer as tcpServer, type Server } from 'node:net';
import { join, posix, resolve } from 'node:path';
import { createServer as tlsServer } from 'node:tls';
import selfsigned from 'selfsigned';

export type Source = { label: string; get: (path: string) => Promise<Buffer | null> };

export function distSource(root: string): Source {
	const dir = resolve(root);
	return {
		label: dir,
		get: async (path) => {
			const file = join(dir, path);
			return existsSync(file) && statSync(file).isFile() ? readFileSync(file) : null;
		},
	};
}

export function devSource(origin: string, prefix: string): Source {
	return {
		label: `${origin}/${prefix}/`,
		get: async (path) => {
			try {
				const res = await fetch(`${origin}/${prefix}/${path}`);
				return res.ok ? Buffer.from(await res.arrayBuffer()) : null;
			} catch {
				return null;
			}
		},
	};
}

const clean = (path: string) => posix.normalize(`/${path}`).slice(1);

type Options = { host: string; port: number; log?: (line: string) => void };

function lineServer(
	listen: (handler: (socket: import('node:net').Socket) => void) => Server,
	terminator: string,
	answer: (line: string) => Promise<string | Buffer>,
	log: (line: string) => void,
) {
	return listen((socket) => {
		let buf = '';
		let done = false;
		socket.setTimeout(10_000, () => socket.destroy());
		socket.on('data', async (chunk) => {
			if (done) return;
			buf += chunk.toString('utf8');
			const end = buf.indexOf(terminator);
			if (end < 0) {
				if (buf.length > 1026) socket.destroy();
				return;
			}
			done = true;
			const line = buf.slice(0, end).replace(/\r$/, '');
			log(`${socket.remoteAddress} ${JSON.stringify(line)}`);
			socket.end(await answer(line));
		});
		socket.on('error', () => socket.destroy());
	});
}

export function serveGopher(source: Source, { host, port, log = console.log }: Options) {
	const crlf = (lines: string[]) => lines.map((l) => `${l}\r\n`).join('') + '.\r\n';
	const lines = (buf: Buffer) => buf.toString('utf8').replace(/\n$/, '').split('\n');
	const menu = (buf: Buffer) =>
		crlf(
			lines(buf).map((line) => {
				if (!line.includes('\t')) return `i${line}\t\t${host}\t${port}`;
				const [display, sel, h = host, p = String(port)] = line.split('\t');
				return [display, sel, h, p].join('\t');
			}),
		);
	const text = (buf: Buffer) => crlf(lines(buf).map((l) => (l.startsWith('.') ? `.${l}` : l)));

	async function answer(raw: string) {
		const sel = raw.split('\t')[0].trim();
		const path = clean(sel);
		if (path === '' || path.endsWith('/')) {
			const map = await source.get(`${path}gophermap`);
			if (map) return menu(map);
		} else {
			const file = await source.get(path);
			if (file) return text(file);
			const map = await source.get(`${path}/gophermap`);
			if (map) return menu(map);
		}
		return crlf([`3Not found: ${sel}\t\t${host}\t${port}`]);
	}

	const server = lineServer((h) => tcpServer(h), '\n', answer, log);
	server.on('error', (e) => log(`gopher server: ${e.message}`));
	return server.listen(port, () => log(`gopher://${host}:${port}/ serving ${source.label}`));
}

async function certificate(host: string) {
	const dir = resolve('node_modules/.cache/gemini');
	const key = join(dir, `${host}.key`);
	const cert = join(dir, `${host}.crt`);
	if (!existsSync(key)) {
		const pems = await selfsigned.generate([{ name: 'commonName', value: host }], {
			notAfterDate: new Date(Date.now() + 10 * 365 * 86_400_000),
			keySize: 2048,
			extensions: [{ name: 'subjectAltName', altNames: [{ type: 2, value: host }] }],
		});
		mkdirSync(dir, { recursive: true });
		writeFileSync(key, pems.private);
		writeFileSync(cert, pems.cert);
	}
	return { key: readFileSync(key), cert: readFileSync(cert) };
}

const types: Record<string, string> = { '.gmi': 'text/gemini', '.md': 'text/markdown', '.txt': 'text/plain' };

export async function serveGemini(source: Source, { host, port, log = console.log }: Options) {
	const respond = (path: string, body: Buffer) => {
		const mime = types[posix.extname(path)] ?? 'application/octet-stream';
		return Buffer.concat([Buffer.from(`20 ${mime}; charset=utf-8\r\n`), body]);
	};

	async function answer(line: string) {
		let url: URL;
		try {
			url = new URL(line);
		} catch {
			return '59 Bad request\r\n';
		}
		if (url.protocol !== 'gemini:') return '53 Proxy request refused\r\n';
		const pathname = decodeURIComponent(url.pathname || '/');
		const path = clean(pathname);
		if (path === '' || path.endsWith('/')) {
			const index = await source.get(`${path}index.gmi`);
			return index ? respond('index.gmi', index) : '51 Not found\r\n';
		}
		const file = await source.get(path);
		if (file) return respond(path, file);
		if (await source.get(`${path}/index.gmi`)) return `31 /${path}/\r\n`;
		return '51 Not found\r\n';
	}

	const options = await certificate(host);
	const server = lineServer((h) => tlsServer(options, h), '\r\n', answer, log);
	server.on('error', (e) => log(`gemini server: ${e.message}`));
	return server.listen(port, () => log(`gemini://${host}:${port}/ serving ${source.label}`));
}
