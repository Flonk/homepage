import { capsuleIndex } from '../../smallweb/gemini';

export async function GET() {
	return new Response(await capsuleIndex(), { headers: { 'Content-Type': 'text/gemini; charset=utf-8' } });
}
