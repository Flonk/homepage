export const CONE_FIRST_NM = 390;
export const CONE_LAST_NM = 730;
const CONE_STEP_NM = 5;

const CONE_LMS: [number, number, number][] = [
	[0.00042, 0.00037, 0.00955],
	[0.00105, 0.00096, 0.02382],
	[0.00241, 0.00227, 0.05665],
	[0.00483, 0.0047, 0.12245],
	[0.00872, 0.00879, 0.23301],
	[0.01338, 0.01453, 0.38136],
	[0.01845, 0.02166, 0.54362],
	[0.02293, 0.02957, 0.67447],
	[0.02819, 0.03946, 0.80256],
	[0.03411, 0.05182, 0.90357],
	[0.04026, 0.06478, 0.99102],
	[0.04494, 0.07588, 0.99152],
	[0.04986, 0.08705, 0.95539],
	[0.05534, 0.09819, 0.86024],
	[0.06472, 0.11627, 0.7867],
	[0.08069, 0.14454, 0.73827],
	[0.09948, 0.17589, 0.64636],
	[0.1188, 0.2054, 0.51641],
	[0.14014, 0.23575, 0.39033],
	[0.16395, 0.26806, 0.29032],
	[0.19156, 0.30363, 0.21187],
	[0.23293, 0.35706, 0.16053],
	[0.28896, 0.42776, 0.12284],
	[0.35972, 0.51559, 0.0889],
	[0.44368, 0.61552, 0.06082],
	[0.53649, 0.71915, 0.04281],
	[0.62856, 0.81661, 0.0292],
	[0.70472, 0.88555, 0.01939],
	[0.77063, 0.93569, 0.0126],
	[0.82571, 0.96886, 0.00809],
	[0.88101, 0.99522, 0.00509],
	[0.91907, 0.99719, 0.00317],
	[0.9402, 0.97719, 0.00196],
	[0.96573, 0.95658, 0.0012],
	[0.98145, 0.91775, 0.00074],
	[0.99449, 0.87321, 0.00046],
	[0.99999, 0.81351, 0.00028],
	[0.99231, 0.74029, 0.00018],
	[0.96943, 0.65327, 0.00011],
	[0.9556, 0.5726, 0.00007],
	[0.92767, 0.4926, 0.00004],
	[0.88597, 0.41125, 0.00003],
	[0.83398, 0.33443, 0.00002],
	[0.7751, 0.26487, 0.00001],
	[0.70571, 0.20527, 0.00001],
	[0.63077, 0.15624, 0.00001],
	[0.55422, 0.11664, 0.0],
	[0.47994, 0.08559, 0.0],
	[0.40071, 0.06211, 0.0],
	[0.32786, 0.04449, 0.0],
	[0.26578, 0.03143, 0.0],
	[0.21328, 0.0218, 0.0],
	[0.16514, 0.01545, 0.0],
	[0.12475, 0.01071, 0.0],
	[0.09301, 0.0073, 0.0],
	[0.06851, 0.00497, 0.0],
	[0.04987, 0.00344, 0.0],
	[0.03582, 0.00238, 0.0],
	[0.02538, 0.00164, 0.0],
	[0.01772, 0.00112, 0.0],
	[0.01217, 0.00076, 0.0],
	[0.00847, 0.00053, 0.0],
	[0.0059, 0.00037, 0.0],
	[0.00409, 0.00025, 0.0],
	[0.0028, 0.00017, 0.0],
	[0.00192, 0.00012, 0.0],
	[0.00133, 0.00008, 0.0],
	[0.00092, 0.00006, 0.0],
	[0.00064, 0.00004, 0.0],
];

const SLOPE: [number, number, number][] = (() => {
	const n = CONE_LMS.length;
	const out: [number, number, number][] = CONE_LMS.map(() => [0, 0, 0]);
	for (let c = 0; c < 3; c++) {
		const d: number[] = [];
		for (let i = 0; i < n - 1; i++) d.push((CONE_LMS[i + 1][c] - CONE_LMS[i][c]) / CONE_STEP_NM);
		for (let i = 0; i < n; i++) {
			let m = i === 0 ? d[0] : i === n - 1 ? d[n - 2] : (d[i - 1] + d[i]) / 2;
			if (i > 0 && i < n - 1 && d[i - 1] * d[i] <= 0) m = 0;
			else {
				if (i > 0 && Math.abs(m) > 3 * Math.abs(d[i - 1])) m = 3 * d[i - 1];
				if (i < n - 1 && Math.abs(m) > 3 * Math.abs(d[i])) m = 3 * d[i];
			}
			out[i][c] = m;
		}
	}
	return out;
})();

export function coneResponse(nm: number): [number, number, number] {
	if (nm <= CONE_FIRST_NM || nm >= CONE_LAST_NM) {
		return nm <= CONE_FIRST_NM ? [...CONE_LMS[0]] : [0, 0, 0];
	}
	const x = (nm - CONE_FIRST_NM) / CONE_STEP_NM;
	const i = Math.floor(x);
	const t = x - i;
	const h = CONE_STEP_NM;
	const h00 = (1 + 2 * t) * (1 - t) * (1 - t);
	const h10 = t * (1 - t) * (1 - t);
	const h01 = t * t * (3 - 2 * t);
	const h11 = t * t * (t - 1);
	const out: [number, number, number] = [0, 0, 0];
	for (let c = 0; c < 3; c++) {
		out[c] = Math.max(
			0,
			h00 * CONE_LMS[i][c] +
				h10 * h * SLOPE[i][c] +
				h01 * CONE_LMS[i + 1][c] +
				h11 * h * SLOPE[i + 1][c],
		);
	}
	return out;
}

const M_PEAK_NM = (() => {
	let best = 0;
	let at = 0;
	for (let nm = CONE_FIRST_NM; nm <= CONE_LAST_NM; nm += 0.25) {
		const v = coneResponse(nm)[1];
		if (v > best) {
			best = v;
			at = nm;
		}
	}
	return at;
})();
const MIRROR_ABOUT = 2 * M_PEAK_NM;

type Eye = 'human' | 'mirrored';

export function eyeResponse(nm: number, eye: Eye = 'human'): [number, number, number] {
	const h = coneResponse(nm);
	if (eye === 'human') return h;
	return [coneResponse(MIRROR_ABOUT - nm)[2], h[1], h[2]];
}

export const FILTER_SHORT_NM = 610;
export const FILTER_LONG_NM = 625;
const FILTER_EDGE_NM = 12;

const smoothstep = (t: number) => {
	const x = Math.min(1, Math.max(0, t));
	return x * x * (3 - 2 * x);
};

export function filterPair(nm: number): { short: number; long: number } {
	return {
		short: 1 - smoothstep((nm - (FILTER_SHORT_NM - FILTER_EDGE_NM / 2)) / FILTER_EDGE_NM),
		long: smoothstep((nm - (FILTER_LONG_NM - FILTER_EDGE_NM / 2)) / FILTER_EDGE_NM),
	};
}

const filteredPeaks = (() => {
	const peak = [0, 0, 0, 0];
	for (let nm = CONE_FIRST_NM; nm <= CONE_LAST_NM; nm += 0.25) {
		const c = coneResponse(nm);
		const t = filterPair(nm);
		const v = [c[0] * t.short, c[1] * t.short, c[2] * t.short, c[0] * t.long];
		for (let i = 0; i < 4; i++) peak[i] = Math.max(peak[i], v[i]);
	}
	return peak.map((v) => v || 1);
})();

export function filteredResponse(nm: number): [number, number, number, number] {
	const c = coneResponse(nm);
	const t = filterPair(nm);
	return [
		(c[0] * t.short) / filteredPeaks[0],
		(c[1] * t.short) / filteredPeaks[1],
		(c[2] * t.short) / filteredPeaks[2],
		(c[0] * t.long) / filteredPeaks[3],
	];
}

const HUE_LO = 400;
const HUE_HI = 700;
const HUE_STEP = 0.5;

const hueWalk = (eye: Eye) => {
	const arc: number[] = [0];
	let total = 0;
	const at = (nm: number) => {
		const v = eyeResponse(nm, eye);
		const sum = v[0] + v[1] + v[2] || 1e-9;
		return [v[0] / sum, v[1] / sum, v[2] / sum, sum];
	};
	for (let nm = HUE_LO; nm < HUE_HI; nm += HUE_STEP) {
		const a = at(nm);
		const b = at(nm + HUE_STEP);
		const weight = Math.min(1, Math.min(a[3], b[3]) / 0.05);
		total += weight * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
		arc.push(total);
	}
	return { arc, total };
};

const HUMAN_HUE = hueWalk('human');
const MIRRORED_HUE = hueWalk('mirrored');

export const MIRRORED_LAPS = MIRRORED_HUE.total / HUMAN_HUE.total;

const arcAt = (arc: number[], nm: number) =>
	arc[Math.min(arc.length - 1, Math.max(0, Math.round((nm - HUE_LO) / HUE_STEP)))];

const humanHueAt = (fraction: number) => {
	const want = fraction * HUMAN_HUE.total;
	let lo = 0;
	let hi = HUMAN_HUE.arc.length - 1;
	while (lo < hi) {
		const mid = (lo + hi) >> 1;
		if (HUMAN_HUE.arc[mid] < want) lo = mid + 1;
		else hi = mid;
	}
	return HUE_LO + lo * HUE_STEP;
};

export function mirroredStandIn(nm: number): { nm: number; lap: number } {
	const along = arcAt(MIRRORED_HUE.arc, nm) / HUMAN_HUE.total;
	const lap = Math.floor(along);
	const into = along - lap;
	return { lap, nm: humanHueAt(lap % 2 === 0 ? into : 1 - into) };
}
