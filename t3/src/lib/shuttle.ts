type Shuttle = {
	seconds: number;
	hold?: number;
	edge?: number;
};

const HOLD = 2;
const EDGE = 0.2;

function ease(p: number, e: number): number {
	if (e <= 0) return p;
	const top = 1 / (1 - e);
	if (p < e) return (top * p * p) / (2 * e);
	if (p <= 1 - e) return top * (p - e / 2);
	const left = 1 - p;
	return 1 - (top * left * left) / (2 * e);
}

function unease(x: number, e: number): number {
	if (e <= 0) return x;
	const top = 1 / (1 - e);
	const first = (top * e) / 2;
	if (x < first) return Math.sqrt((2 * e * x) / top);
	if (x <= 1 - first) return x / top + e / 2;
	return 1 - Math.sqrt((2 * e * (1 - x)) / top);
}

export function shuttleAt(t: number, { seconds, hold = HOLD, edge = EDGE }: Shuttle): number {
	const leg = Math.max(0.001, seconds / 2);
	const period = 2 * leg + 2 * hold;
	const u = ((t % period) + period) % period;
	if (u < leg) return ease(u / leg, edge);
	if (u < leg + hold) return 1;
	if (u < 2 * leg + hold) return 1 - ease((u - leg - hold) / leg, edge);
	return 0;
}

export function shuttleEntry(at: number, { seconds, edge = EDGE }: Shuttle): number {
	const leg = Math.max(0.001, seconds / 2);
	return unease(Math.min(1, Math.max(0, at)), edge) * leg;
}

export function sineAt(t: number, { seconds, hold = HOLD }: Shuttle): number {
	const cycle = seconds + 2 * hold;
	return 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / cycle);
}
