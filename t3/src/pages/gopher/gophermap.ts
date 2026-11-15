import { gophermap } from '../../smallweb/gopher';

export async function GET() {
	return new Response(await gophermap('md'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
