import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, normalize, resolve } from 'node:path';
import { createServer } from 'node:tls';
import selfsigned from 'selfsigned';

const root = resolve('dist/gemini');
const host = process.env.GEMINI_HOST ?? 'localhost';
const port = Number(process.env.GEMINI_PORT ?? 1965);
const certDir = resolve('node_modules/.cache/gemini');

if (!existsSync(join(root, 'index.gmi'))) {
	console.error(`${root}/index.gmi is missing; run npm run build first`);
	process.exit(1);
}

async function certificate() {
	const key = join(certDir, `${host}.key`);
	const cert = join(certDir, `${host}.crt`);
	if (!existsSync(key)) {
		const pems = await selfsigned.generate([{ name: 'commonName', value: host }], {
			days: 3650,
			keySize: 2048,
			extensions: [{ name: 'subjectAltName', altNames: [{ type: 2, value: host }] }],
		});
		mkdirSync(certDir, { recursive: true });
		writeFileSync(key, pems.private);
		writeFileSync(cert, pems.cert);
	}
	return { key: readFileSync(key), cert: readFileSync(cert) };
}

const types: Record<string, string> = { '.gmi': 'text/gemini', '.md': 'text/markdown', '.txt': 'text/plain' };

function answer(line: string) {
	let url: URL;
	try {
		url = new URL(line);
	} catch {
		return '59 Bad request\r\n';
	}
	if (url.protocol !== 'gemini:') return '53 Proxy request refused\r\n';
	const pathname = decodeURIComponent(url.pathname || '/');
	const path = resolve(root, `.${normalize(`/${pathname}`)}`);
	if (!path.startsWith(root) || !existsSync(path)) return '51 Not found\r\n';
	if (statSync(path).isDirectory()) {
		if (!pathname.endsWith('/')) return `31 ${pathname}/\r\n`;
		const index = join(path, 'index.gmi');
		return existsSync(index) ? respond(index) : '51 Not found\r\n';
	}
	return respond(path);
}

function respond(file: string) {
	const ext = file.slice(file.lastIndexOf('.'));
	const mime = types[ext] ?? 'application/octet-stream';
	return Buffer.concat([Buffer.from(`20 ${mime}; charset=utf-8\r\n`), readFileSync(file)]);
}

createServer(await certificate(), (socket) => {
	let buf = '';
	socket.setTimeout(10_000, () => socket.destroy());
	socket.on('data', (chunk) => {
		buf += chunk.toString('utf8');
		const end = buf.indexOf('\r\n');
		if (end < 0) {
			if (buf.length > 1026) socket.end('59 Request too long\r\n');
			return;
		}
		const line = buf.slice(0, end);
		console.log(`${socket.remoteAddress} ${line}`);
		socket.end(answer(line));
	});
	socket.on('error', () => socket.destroy());
}).listen(port, () => console.log(`gemini://${host}:${port}/ serving ${root}`));
