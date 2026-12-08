export type BrushedSteel = {
	width: number;
	height: number;
	taper?: number;
	seed?: number;
};

const STEEL: [number, number][] = [
	[0, 38],
	[0.2, 72],
	[0.34, 150],
	[0.42, 118],
	[0.62, 76],
	[1, 30],
];

const GRAIN = 360;
const WEAR = 7;

function lit(t: number): number {
	for (let k = 1; k < STEEL.length; k++) {
		const [t1, v1] = STEEL[k];
		const [t0, v0] = STEEL[k - 1];
		if (t <= t1) return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0);
	}
	return STEEL[STEEL.length - 1][1];
}

export function brushedSteel({ width, height, taper = 1, seed = 11 }: BrushedSteel): HTMLCanvasElement {
	let state = seed;
	const rand = () => (state = (state * 16807) % 2147483647) / 2147483647;
	const raw = Array.from({ length: GRAIN }, rand);
	const grain = raw.map(
		(_, i) => (raw[Math.max(0, i - 1)] + 2 * raw[i] + raw[Math.min(GRAIN - 1, i + 1)]) / 4,
	);
	const phase = Array.from({ length: GRAIN }, () => rand() * Math.PI * 2);
	const wear = Array.from({ length: WEAR * WEAR }, rand);
	const wearAt = (u: number, v: number) => {
		const x = u * (WEAR - 1);
		const y = v * (WEAR - 1);
		const i = Math.min(WEAR - 2, Math.floor(x));
		const j = Math.min(WEAR - 2, Math.floor(y));
		const tx = x - i;
		const ty = y - j;
		const at = (p: number, q: number) => wear[q * WEAR + p];
		const top = at(i, j) + (at(i + 1, j) - at(i, j)) * tx;
		const bottom = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * tx;
		return top + (bottom - top) * ty;
	};

	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext('2d')!;
	const image = ctx.createImageData(width, height);
	for (let py = 0; py < height; py++) {
		const y = (py + 0.5) / height - 0.5;
		for (let px = 0; px < width; px++) {
			const along = (px + 0.5) / width;
			const half = 0.5 * (taper + (1 - taper) * along);
			const across = (y / half + 1) / 2;
			if (across < 0 || across > 1) continue;
			const g = Math.min(GRAIN - 1, Math.floor(across * GRAIN));
			const streak = (grain[g] - 0.5) * (0.75 + 0.25 * Math.sin(along * 5 + phase[g]));
			const v = lit(across) * (1 + streak * 0.32) * (0.9 + 0.2 * wearAt(along, across));
			const o = (py * width + px) * 4;
			image.data[o] = v * 0.97;
			image.data[o + 1] = v;
			image.data[o + 2] = v * 1.06;
			image.data[o + 3] = 255;
		}
	}
	ctx.putImageData(image, 0, 0);
	return canvas;
}
