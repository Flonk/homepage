export type Rgb = [number, number, number];

const byte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));

export function rgbCss(rgb: Rgb): string;
export function rgbCss(r: number, g: number, b: number): string;
export function rgbCss(r: Rgb | number, g?: number, b?: number): string {
	const [x, y, z] = Array.isArray(r) ? r : [r, g!, b!];
	return `rgb(${byte(x)} ${byte(y)} ${byte(z)})`;
}

export function rgbaCss(rgb: Rgb, alpha: number): string {
	const [r, g, b] = rgb;
	const a = Math.max(0, Math.min(1, alpha));
	return `rgb(${byte(r)} ${byte(g)} ${byte(b)} / ${a})`;
}

export function parseHex(css: string): Rgb | null {
	const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(css.trim())?.[1];
	if (!hex) return null;
	const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
	return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as Rgb;
}

export function hslToRgb(h: number, s: number, l: number): Rgb {
	const f = (n: number) => {
		const k = (n + h * 12) % 12;
		const a = s * Math.min(l, 1 - l);
		return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
	};
	return [f(0), f(8), f(4)];
}
