import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const S = 4;

const TILE = 26;
const DOTS = 109;

const dotAlpha = (r) => (r <= 0.4 ? 0.55 : r >= 0.7 ? 0 : (0.55 * (0.7 - r)) / 0.3);

function drawDots(strength = 1) {
	const size = TILE * S;
	const points = [];
	for (let i = 0; i < DOTS; i++) {
		points.push([(TILE / DOTS) * ((10 * i) % DOTS), (TILE / DOTS) * ((3 * i) % DOTS)]);
	}
	const pixels = Buffer.alloc(size * size * 4);
	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) {
			const px = (x + 0.5) / S;
			const py = (y + 0.5) / S;
			let nearest = Infinity;
			for (const [dx, dy] of points) {
				const ax = Math.abs(px - dx);
				const ay = Math.abs(py - dy);
				nearest = Math.min(nearest, Math.hypot(Math.min(ax, TILE - ax), Math.min(ay, TILE - ay)));
			}
			const at = (y * size + x) * 4;
			pixels[at] = pixels[at + 1] = pixels[at + 2] = 255;
			pixels[at + 3] = Math.round(dotAlpha(nearest) * strength * 255);
		}
	}
	return png(size, size, 6, pixels);
}

const NOISE = 128;

function drawNoise(opacity = 0.4) {
	const random = mulberry32(0x7e3);
	const values = Array.from({ length: NOISE * NOISE }, () => Math.floor(random() * 256));
	const size = NOISE * S;
	const pixels = Buffer.alloc(size * size * 2);
	const alpha = Math.round(opacity * 255);
	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) {
			const at = (y * size + x) * 2;
			pixels[at] = values[Math.floor(y / S) * NOISE + Math.floor(x / S)];
			pixels[at + 1] = alpha;
		}
	}
	return png(size, size, 4, pixels);
}

function mulberry32(seed) {
	return () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function png(width, height, colourType, pixels) {
	const channels = colourType === 6 ? 4 : 2;
	const stride = width * channels;
	const rows = Buffer.alloc(height * (stride + 1));
	for (let y = 0; y < height; y++) pixels.copy(rows, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
	const header = Buffer.alloc(13);
	header.writeUInt32BE(width, 0);
	header.writeUInt32BE(height, 4);
	header[8] = 8;
	header[9] = colourType;
	return Buffer.concat([
		Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
		chunk('IHDR', header),
		chunk('IDAT', deflateSync(rows, { level: 9 })),
		chunk('IEND', Buffer.alloc(0)),
	]);
}

function chunk(type, data) {
	const length = Buffer.alloc(4);
	length.writeUInt32BE(data.length);
	const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
	const crc = Buffer.alloc(4);
	crc.writeUInt32BE(crc32(body));
	return Buffer.concat([length, body, crc]);
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
	let c = n;
	for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
	return c >>> 0;
});

function crc32(bytes) {
	let c = 0xffffffff;
	for (const byte of bytes) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
	return (c ^ 0xffffffff) >>> 0;
}

writeFileSync('public/assets/chrome-dots.png', drawDots());
writeFileSync('public/assets/chrome-noise.png', drawNoise());
writeFileSync('public/assets/code-dots.png', drawDots(0.16));
writeFileSync('public/assets/code-noise.png', drawNoise(0.06));
console.log('wrote the chrome and code tiles to public/assets');
