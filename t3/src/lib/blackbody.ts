export type Rgb = [number, number, number];

export function blackbodyXy(kelvin: number): [number, number] {
	const t = Math.min(25000, Math.max(1667, kelvin));
	const x =
		t <= 4000
			? -0.2661239e9 / t ** 3 - 0.2343589e6 / t ** 2 + 0.8776956e3 / t + 0.17991
			: -3.0258469e9 / t ** 3 + 2.1070379e6 / t ** 2 + 0.2226347e3 / t + 0.24039;
	const y =
		t <= 2222
			? -1.1063814 * x ** 3 - 1.3481102 * x ** 2 + 2.18555832 * x - 0.20219683
			: t <= 4000
				? -0.9549476 * x ** 3 - 1.37418593 * x ** 2 + 2.09137015 * x - 0.16748867
				: 3.081758 * x ** 3 - 5.8733867 * x ** 2 + 3.75112997 * x - 0.37001483;
	return [x, y];
}

export function blackbodyLinearRgb(kelvin: number): Rgb {
	const [x, y] = blackbodyXy(kelvin);
	const X = x / y;
	const Z = (1 - x - y) / y;
	return [
		3.2404542 * X - 1.5371385 - 0.4985314 * Z,
		-0.969266 * X + 1.8760108 + 0.041556 * Z,
		0.0556434 * X - 0.2040259 + 1.0572252 * Z,
	];
}

export const NEUTRAL_KELVIN = 6500;

export function whiteBalanceGains(kelvin: number): Rgb {
	const light = blackbodyLinearRgb(kelvin);
	const neutral = blackbodyLinearRgb(NEUTRAL_KELVIN);
	const gains = light.map((v, i) => neutral[i] / v) as Rgb;
	const luminance = 0.2126 * gains[0] + 0.7152 * gains[1] + 0.0722 * gains[2];
	return gains.map((g) => g / luminance) as Rgb;
}
