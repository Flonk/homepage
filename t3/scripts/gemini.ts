import { distSource, serveGemini } from '../src/smallweb/serve';

const source = distSource('dist/gemini');
if (!(await source.get('index.gmi'))) {
	console.error(`${source.label}/index.gmi is missing; run npm run build first`);
	process.exit(1);
}
await serveGemini(source, { host: process.env.GEMINI_HOST ?? 'localhost', port: Number(process.env.GEMINI_PORT ?? 1965) });
