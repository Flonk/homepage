import { graph } from '../content/series/milk/components/graph';

export const GET = () => new Response(JSON.stringify(graph), { headers: { 'Content-Type': 'application/json' } });
