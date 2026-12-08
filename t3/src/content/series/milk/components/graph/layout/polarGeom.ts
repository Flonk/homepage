import type { Box, Point } from './types';

export type Shift = { m: number; dx: number; dy: number };
export type Half = { a: number; c: number };
export type Region = { hs: Half[]; mid: number };

export const SAME: Shift = { m: 1, dx: 0, dy: 0 };
export const at = (t: Shift, [x, y]: Point): Point => [t.m * x + t.dx, y + t.dy];
export const boxAt = (t: Shift, b: Box): Box => {
	const [xa] = at(t, [b.x0, 0]);
	const [xb] = at(t, [b.x1, 0]);
	return { x0: Math.min(xa, xb), x1: Math.max(xa, xb), y0: b.y0 + t.dy, y1: b.y1 + t.dy };
};
export const union = (boxes: Box[]): Box => ({
	x0: Math.min(...boxes.map((b) => b.x0)),
	x1: Math.max(...boxes.map((b) => b.x1)),
	y0: Math.min(...boxes.map((b) => b.y0)),
	y1: Math.max(...boxes.map((b) => b.y1)),
});
export const boxAround = (points: Point[], pad: number): Box => ({
	x0: Math.min(...points.map(([x]) => x)) - pad,
	x1: Math.max(...points.map(([x]) => x)) + pad,
	y0: Math.min(...points.map(([, y]) => y)) - pad,
	y1: Math.max(...points.map(([, y]) => y)) + pad,
});
export const moveBox = (b: Box, x: number, y: number): Box => ({ x0: b.x0 + x, x1: b.x1 + x, y0: b.y0 + y, y1: b.y1 + y });
export const hits = (a: Box, b: Box, g: number) => a.x0 < b.x1 + g && b.x0 < a.x1 + g && a.y0 < b.y1 + g && b.y0 < a.y1 + g;

export const near = (b: Box) => Math.hypot(Math.max(0, b.x0, -b.x1), Math.max(0, b.y0, -b.y1));
export const far = (b: Box) => Math.hypot(Math.max(Math.abs(b.x0), Math.abs(b.x1)), Math.max(Math.abs(b.y0), Math.abs(b.y1)));

export const turn = (t: number, ref: number) => t + 2 * Math.PI * Math.round((ref - t) / (2 * Math.PI));
export const angleIn = (g: Region, t: number) => turn(t, g.mid);
export const spanAt = (g: Region, r: number): [number, number] => {
	let lo = g.mid - Math.PI;
	let hi = g.mid + Math.PI;
	for (const h of g.hs) {
		const q = h.c / r;
		if (q > 1) return [g.mid, g.mid];
		if (q < -1) continue;
		const w = Math.acos(q);
		const c = turn(h.a, g.mid);
		lo = Math.max(lo, c - w);
		hi = Math.min(hi, c + w);
	}
	return hi > lo ? [lo, hi] : [lo, lo];
};
export const holds = (g: Region, [x, y]: Point) => g.hs.every((h) => Math.cos(h.a) * x + Math.sin(h.a) * y >= h.c - 1e-6);
export const fits = (g: Region, b: Box) =>
	holds(g, [b.x0, b.y0]) && holds(g, [b.x1, b.y0]) && holds(g, [b.x0, b.y1]) && holds(g, [b.x1, b.y1]);
export const above = (a: number, d: number): Half => ({ a: a + Math.PI / 2, c: d });
export const below = (a: number, d: number): Half => ({ a: a - Math.PI / 2, c: d });
export const facing = ([x, y]: Point, c: number): Half => ({ a: Math.atan2(y, x), c });
export const wedge = (a0: number, a1: number): Region => ({ hs: [above(a0, 0), below(a1, 0)], mid: (a0 + a1) / 2 });
export const anywhere = (mid: number): Region => ({ hs: [], mid });

export const area = (g: Region, ra: number, rb: number) => {
	if (rb <= ra) return 0;
	const k = 24;
	const h = (rb - ra) / k;
	let t = 0;
	for (let i = 0; i < k; i++) {
		const r = ra + (i + 0.5) * h;
		const [a, b] = spanAt(g, r);
		t += r * Math.max(0, b - a) * h;
	}
	return t;
};
export const reach = (g: Region, ra: number, W: number) => {
	if (W <= 0) return ra;
	let hi = ra + 200;
	while (area(g, ra, hi) < W && hi < 1e6) hi = ra + (hi - ra) * 2;
	let lo = ra;
	for (let i = 0; i < 22; i++) {
		const mid = (lo + hi) / 2;
		if (area(g, ra, mid) < W) lo = mid;
		else hi = mid;
	}
	return hi;
};
export const settle = (b: Box, t: number, r: number): Box => {
	const [c, s] = [Math.cos(t), Math.sin(t)];
	let lo = 0;
	let hi = r + Math.hypot(b.x1 - b.x0, b.y1 - b.y0) + Math.hypot(b.x0, b.y0) + 1;
	for (let i = 0; i < 26; i++) {
		const mid = (lo + hi) / 2;
		if (near(moveBox(b, mid * c, mid * s)) < r) lo = mid;
		else hi = mid;
	}
	return moveBox(b, hi * c, hi * s);
};
