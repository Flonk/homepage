import type { Box } from '../layout';

// How many cells across and down the picture is cut into, at most.
const CELLS = 96;

/* A grid over the picture, of things with boxes: what lies over a box is
   found by the cells it covers, not by looking at everything, which for a
   graph many times this one's size is too much to do for every tile. In
   the order given, so what is drawn over what stays so. */
export const makeGrid = <T,>(items: T[], boxOf: (t: T) => Box, bounds: Box) => {
	const w = bounds.x1 - bounds.x0;
	const h = bounds.y1 - bounds.y0;
	const size = Math.max(w, h) / CELLS || 1;
	const across = Math.max(1, Math.ceil(w / size));
	const down = Math.max(1, Math.ceil(h / size));
	const cells: number[][] = Array.from({ length: across * down }, () => []);
	const column = (x: number) => Math.min(across - 1, Math.max(0, Math.floor((x - bounds.x0) / size)));
	const row = (y: number) => Math.min(down - 1, Math.max(0, Math.floor((y - bounds.y0) / size)));
	const boxes = items.map(boxOf);
	boxes.forEach((b, i) => {
		for (let r = row(b.y0); r <= row(b.y1); r++) for (let c = column(b.x0); c <= column(b.x1); c++) cells[r * across + c].push(i);
	});
	// Those over `b`, each once, in the order given.
	const over = (b: Box): T[] => {
		const found = new Set<number>();
		for (let r = row(b.y0); r <= row(b.y1); r++)
			for (let c = column(b.x0); c <= column(b.x1); c++)
				for (const i of cells[r * across + c]) {
					const x = boxes[i];
					if (x.x1 >= b.x0 && x.x0 <= b.x1 && x.y1 >= b.y0 && x.y0 <= b.y1) found.add(i);
				}
		return [...found].sort((a, z) => a - z).map((i) => items[i]);
	};
	return { over };
};
