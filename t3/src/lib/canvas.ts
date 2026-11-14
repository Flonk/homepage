export function pixelRatio(): number {
	const most = matchMedia('(pointer: coarse)').matches ? 1.5 : 2;
	return Math.min(window.devicePixelRatio || 1, most);
}
