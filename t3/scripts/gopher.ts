import { distSource, serveGopher } from '../src/smallweb/serve';

const source = distSource('dist/gopher');
if (!(await source.get('gophermap'))) {
	console.error(`${source.label}/gophermap is missing; run npm run build first`);
	process.exit(1);
}
serveGopher(source, { host: process.env.GOPHER_HOST ?? 'localhost', port: Number(process.env.GOPHER_PORT ?? 7070) });
