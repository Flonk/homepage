const HALF = 90;

function place(i: number): number {
	if (i === 0) return 0;
	const j = Math.floor((i - 1) / 2);
	const side = (i - 1) % 2 === 0 ? -1 : 1;
	if (j === 0) return side;
	const level = Math.floor(Math.log2(j)) + 1;
	const k = j - 2 ** (level - 1);
	return side * ((2 * k + 1) / 2 ** level);
}

export function vizHue(i: number): string {
	const offset = place(i) * HALF;
	return `oklch(from var(--ink-viz) l c calc(h + ${offset.toFixed(1)}))`;
}
