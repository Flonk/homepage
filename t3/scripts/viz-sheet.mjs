import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const args = process.argv.slice(2);
const flag = (name, fallback) => {
	const i = args.indexOf(`--${name}`);
	if (i < 0) return fallback;
	const [, value] = args.splice(i, 2);
	return value;
};
const series = flag('series', 'colour');
const base = flag('base', 'http://localhost:4321');
const port = flag('port', '9334');
const width = Number(flag('width', '1800'));
const scale = flag('scale', '');
const settle = flag('settle', '');
const outArg = flag('out', '');
const [go, sizes] = args;
if (!go) {
	console.log('usage: npm run viz:sheet -- <slide, e.g. 2.1.3> [WxH,WxH…] [--scale 0.5] [--settle ms] [--out file.png] [--series colour]');
	process.exit(1);
}
const out = outArg || path.join(os.tmpdir(), `viz-sheet-${series}-${go}.png`);

const CHROME_FLAGS = [
	'--headless=new',
	`--remote-debugging-port=${port}`,
	`--user-data-dir=${path.join(os.tmpdir(), 'viz-sheet-chrome')}`,
	'--max-active-webgl-contexts=256',
	'--no-first-run',
	'about:blank',
];
const versionOf = () => fetch(`http://127.0.0.1:${port}/json/version`).then((r) => r.json()).catch(() => null);
let version = await versionOf();
if (!version) {
	spawn('claude-chrome', CHROME_FLAGS, { detached: true, stdio: 'ignore' }).unref();
	for (let i = 0; i < 60 && !version; i++) {
		await new Promise((done) => setTimeout(done, 250));
		version = await versionOf();
	}
	if (!version) {
		console.log(`could not start headless claude-chrome on port ${port}`);
		process.exit(1);
	}
}
const ws = new WebSocket(version.webSocketDebuggerUrl);
let id = 0;
const waiting = new Map();
const send = (method, params = {}, sessionId) =>
	new Promise((done, fail) => {
		const i = ++id;
		waiting.set(i, (m) => (m.error ? fail(new Error(`${method}: ${m.error.message}`)) : done(m.result)));
		ws.send(JSON.stringify({ id: i, method, params, sessionId }));
	});
ws.onmessage = (e) => {
	const m = JSON.parse(e.data);
	waiting.get(m.id)?.(m);
	waiting.delete(m.id);
};
await new Promise((done) => (ws.onopen = done));

const query = new URLSearchParams();
if (sizes) query.set('sizes', sizes);
if (scale) query.set('scale', scale);
if (settle) query.set('settle', settle);
const url = `${base}/blog/${series}/_ds/sheet/${query.size ? `?${query}` : ''}#${go}`;
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true }, sessionId)).result.value;
try {
	await send('Emulation.setDeviceMetricsOverride', { width, height: 6000, deviceScaleFactor: 1, mobile: false }, sessionId);
	await send('Page.navigate', { url }, sessionId);
	const started = Date.now();
	let ready;
	while (!(ready = await evaluate('document.body?.dataset.ready').catch(() => undefined)) && Date.now() - started < 30000)
		await new Promise((done) => setTimeout(done, 200));
	const height = await evaluate('Math.ceil(document.querySelector("[data-sheet]").getBoundingClientRect().bottom)');
	await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }, sessionId);
	await new Promise((done) => setTimeout(done, 300));
	const shot = await send('Page.captureScreenshot', { format: 'png' }, sessionId);
	fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
	const report = await evaluate('document.body.dataset.report ?? ""');
	console.log(`${url}\n${out} · ${ready ?? 'timed out'} · ${((Date.now() - started) / 1000).toFixed(1)}s`);
	if (report) console.log(report);
} finally {
	await send('Target.closeTarget', { targetId });
	ws.close();
}
