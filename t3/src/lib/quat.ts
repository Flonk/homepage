export type Quat = [number, number, number, number];

export const IDENTITY: Quat = [0, 0, 0, 1];

export const qMul = (a: Quat, b: Quat): Quat => [
	a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
	a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
	a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
	a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];

export const qNorm = (q: Quat): Quat => {
	const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
	return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
};

export const qAxisAngle = (x: number, y: number, z: number, a: number): Quat => {
	const l = Math.hypot(x, y, z);
	if (!l || !a) return IDENTITY;
	const s = Math.sin(a / 2) / l;
	return [x * s, y * s, z * s, Math.cos(a / 2)];
};

export const qSlerp = (q: Quat, target: Quat, t: number): Quat => {
	let dot = q[0] * target[0] + q[1] * target[1] + q[2] * target[2] + q[3] * target[3];
	let to = target;
	if (dot < 0) {
		to = [-target[0], -target[1], -target[2], -target[3]];
		dot = -dot;
	}
	if (dot > 0.9995) {
		return qNorm([
			q[0] + (to[0] - q[0]) * t,
			q[1] + (to[1] - q[1]) * t,
			q[2] + (to[2] - q[2]) * t,
			q[3] + (to[3] - q[3]) * t,
		]);
	}
	const theta = Math.acos(dot);
	const s = Math.sin(theta);
	const wa = Math.sin((1 - t) * theta) / s;
	const wb = Math.sin(t * theta) / s;
	return qNorm([
		q[0] * wa + to[0] * wb,
		q[1] * wa + to[1] * wb,
		q[2] * wa + to[2] * wb,
		q[3] * wa + to[3] * wb,
	]);
};

export const qMatrix = (q: Quat) => {
	const [x, y, z, w] = q;
	return new Float32Array([
		1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w),
		2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w),
		2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y),
	]);
};
