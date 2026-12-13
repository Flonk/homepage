import { decode, linearToOklab, maxChroma, toDisplay, type Space } from '../../../../../lib/gamut';
import { hslToRgb } from '../../../../../lib/rgb';

export type Vec3 = [number, number, number];

const HN = 120;
const LN = 40;

const EDGES: [number, number, number, number][] = [
	[0, 0, 0, 0.5], [120, 0, 120, 0.5], [240, 0, 240, 0.5],
	[60, 0.5, 60, 1], [180, 0.5, 180, 1], [300, 0.5, 300, 1],
	[0, 0.5, 60, 0.5], [60, 0.5, 120, 0.5], [120, 0.5, 180, 0.5],
	[180, 0.5, 240, 0.5], [240, 0.5, 300, 0.5], [300, 0.5, 360, 0.5],
];
const EDGE_STEPS = 16;
const LINE_PATTERN: [number, number][] = [
	[0, -1], [1, -1], [1, 1],
	[0, -1], [1, 1], [0, 1],
];

export const MESH_STRIDE = 6;
export const WIRE_STRIDE = 8;

export const place = (L: number, C: number, h: number): Vec3 => {
	const rad = (h * Math.PI) / 180;
	return [C * Math.cos(rad), L - 0.5, C * Math.sin(rad)];
};

const skin = (space: Space, hDeg: number, l: number) => {
	const lin = hslToRgb(hDeg / 360, 1, l).map(decode);
	const [L, a, b] = linearToOklab(space, lin);
	return { lin, at: [a, L - 0.5, b] as Vec3 };
};

export function mesh(space: Space, display: Space) {
	const verts = new Float32Array((HN + 1) * (LN + 1) * MESH_STRIDE);
	let v = 0;
	for (let li = 0; li <= LN; li++) {
		for (let hi = 0; hi <= HN; hi++) {
			const { lin, at } = skin(space, (hi / HN) * 360, li / LN);
			verts.set([...at, ...toDisplay(space, display, lin)], v);
			v += MESH_STRIDE;
		}
	}

	const index = new Uint16Array(HN * LN * 6);
	let i = 0;
	for (let li = 0; li < LN; li++) {
		for (let hi = 0; hi < HN; hi++) {
			const a = li * (HN + 1) + hi;
			const b = a + 1;
			const c = a + HN + 1;
			const d = c + 1;
			index.set([a, c, d, a, d, b], i);
			i += 6;
		}
	}
	return { verts, index };
}

export function wire(space: Space) {
	const out: number[] = [];
	for (const [h0, l0, h1, l1] of EDGES) {
		for (let i = 0; i < EDGE_STEPS; i++) {
			const f0 = i / EDGE_STEPS;
			const f1 = (i + 1) / EDGE_STEPS;
			const p0 = skin(space, h0 + (h1 - h0) * f0, l0 + (l1 - l0) * f0).at;
			const p1 = skin(space, h0 + (h1 - h0) * f1, l0 + (l1 - l0) * f1).at;
			for (const [end, side] of LINE_PATTERN) out.push(...p0, ...p1, end, side);
		}
	}
	return new Float32Array(out);
}

const inside = (space: Space, [x, y, z]: Vec3) => {
	const l = y + 0.5;
	if (l <= 0 || l >= 1) return false;
	let h = (Math.atan2(z, x) * 180) / Math.PI;
	if (h < 0) h += 360;
	return Math.hypot(x, z) <= maxChroma(space, l, h);
};

const SPACES: Space[] = ["srgb", "p3", "rec2020"];
let reach: { sphere: number; axis: number; along: number; tilt: number } | null = null;

export function bounds(tilt: number) {
	if (reach && reach.tilt === tilt) return reach;
	let sphere = 0;
	let axis = 0;
	let along = 0;
	for (const space of SPACES) {
		const { verts } = mesh(space, space);
		for (let i = 0; i < verts.length; i += MESH_STRIDE) {
			const rho = Math.hypot(verts[i], verts[i + 2]);
			const y = Math.abs(verts[i + 1]);
			sphere = Math.max(sphere, Math.hypot(rho, y));
			axis = Math.max(axis, rho);
			along = Math.max(along, y * Math.cos(tilt) + rho * Math.sin(tilt));
		}
	}
	reach = { sphere, axis, along, tilt };
	return reach;
}

export function dotAlpha(space: Space, p: Vec3, toEye: Vec3) {
	const along = (t: number): Vec3 => [p[0] + toEye[0] * t, p[1] + toEye[1] * t, p[2] + toEye[2] * t];
	if (!inside(space, p)) return 1;
	const STEP = 0.06;
	let t = 0;
	while (t < 1.4 && inside(space, along(t))) t += STEP;
	let lo = Math.max(0, t - STEP);
	let hi = t;
	for (let i = 0; i < 5; i++) {
		const mid = (lo + hi) / 2;
		if (inside(space, along(mid))) lo = mid;
		else hi = mid;
	}
	return Math.max(0.16, Math.exp(-3 * lo));
}
