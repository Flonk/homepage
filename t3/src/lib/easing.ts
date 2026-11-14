const RATE = 4;

export function approach(from: number, to: number, dt: number, rate = RATE): number {
	return from + (to - from) * (1 - Math.exp(-rate * dt));
}

export function chaseAt(t: number, stops: number[], seconds: number, rate = RATE): number {
	const lap = stops.length * seconds;
	const into = ((t % lap) + lap) % lap;
	let at = stops[0];
	for (const stop of stops) at = approach(at, stop, seconds, rate);
	for (let i = 0; i < stops.length; i++) {
		const span = Math.min(seconds, into - i * seconds);
		if (span <= 0) break;
		at = approach(at, stops[i], span, rate);
	}
	return at;
}
