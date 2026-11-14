import { MARK_OVERHANG, NODE_H, ROW_GAP, SIDE_GAP, PANEL_PADDING, type Node } from '../client/base';
import { toolbarHeight } from '../toolbar';
import type { Panel } from './types';

const TIME_WIDTH = 28 * NODE_H;
const COLUMN_LEAST = 4 * NODE_H;
const MOST_MARKS = 8;
const STEPS = [7, 14, 30, 90, 180, 365];
const said = (days: number, step: number) => (days === 0 ? '0' : step < 30 ? `${days / 7} wk` : step < 365 ? `${days / 30} mo` : `${days / 365} yr`);

const ripeningDays = (k: Node) => (k.axes!.days[0] + k.axes!.days[1]) / 2;

export const layRipeningGrid = (family: Node, cheeses: Node[], firmnesses: string[], photoSize: number, scale = 1): Panel => {
	const COLUMN = COLUMN_LEAST * scale;
	const PADDING = PANEL_PADDING * scale;
	const ROW = ROW_GAP * scale;
	const SIDE = SIDE_GAP * scale;
	const columns = family.table?.columns;
	const rowNames = family.table?.rows ?? firmnesses;
	const firmness = (k: Node) => rowNames.indexOf(family.table ? k.axes!.row! : k.axes!.firm);
	const TIME = TIME_WIDTH * scale;
	const least = Math.min(...cheeses.map(ripeningDays));
	const most = Math.max(least + 1, ...cheeses.map((k) => k.axes!.days[1]));
	const step = STEPS.find((d) => (most - least) / d <= MOST_MARKS) ?? 365 * Math.ceil((most - least) / 365 / MOST_MARKS);
	const start = least;
	const end = Math.ceil(most / step) * step;
	const first = Math.ceil(start / step) * step;
	const times: Panel['times'] = columns ? columns.map((c, i) => [i, c]) : Array.from({ length: (end - first) / step + 1 }, (_, i) => [first + i * step, said(first + i * step, step)]);
	const lead = photoSize + PADDING + Math.max(...cheeses.map((k) => k.w)) / 2;
	const columnWidths = (columns ?? []).map((c) => Math.max(COLUMN, ...cheeses.filter((k) => k.axes!.column === c).map((k) => k.w + SIDE)));
	const columnX = (i: number) => photoSize + PADDING + columnWidths.slice(0, i).reduce((t, v) => t + v, 0) + columnWidths[i] / 2;
	const xOf = (days: number) => (columns ? columnX(days) : lead + ((Math.min(Math.max(days, start), end) - start) / (end - start)) * TIME);
	const sure = cheeses.filter((k) => !k.axes!.timeless);
	const spanDays = (i: 0 | 1) => (sure.length ? sure : cheeses).map((k) => k.axes!.days[i]).sort((a, b) => a - b);
	const median = (xs: number[]) => xs[Math.floor(xs.length / 2)];
	const [lo, hi] = [median(spanDays(0)), median(spanDays(1))];
	const guessed = cheeses.filter((k) => k.axes!.timeless);
	const placedDays = (k: Node) => {
		if (columns) return columns.indexOf(k.axes!.column!);
		if (!k.axes!.timeless) return ripeningDays(k);
		const i = guessed.indexOf(k);
		return lo + ((hi - lo) * (i + 0.5)) / guessed.length;
	};
	const classes = cheeses.map(firmness);
	const at = new Map<Node, { x: number; y: number }>();
	const rows: Panel['rows'] = [];
	let y = PADDING;
	for (let c = Math.min(...classes); c <= Math.max(...classes); c++) {
		const extent = (k: Node) => {
			const x = xOf(placedDays(k));
			const spanned = !columns && !k.axes!.timeless;
			return { x, left: Math.min(x - k.w / 2, spanned ? xOf(k.axes!.days[0]) : Infinity), right: Math.max(x + k.w / 2, spanned ? xOf(k.axes!.days[1]) : -Infinity) };
		};
		const inRow = cheeses.filter((k) => firmness(k) === c).sort((a, b) => extent(a).left - extent(b).left);
		const lanes: number[] = [];
		const laneOf = new Map<Node, number>();
		for (const k of inRow) {
			const { left, right } = extent(k);
			let lane = lanes.findIndex((taken) => taken + SIDE <= left);
			if (lane < 0) lane = lanes.push(-Infinity) - 1;
			lanes[lane] = right;
			laneOf.set(k, lane);
		}
		const inLane = (i: number) => inRow.filter((k) => laneOf.get(k) === i);
		const toolbars = lanes.map((_, i) => Math.max(...inLane(i).map(toolbarHeight)));
		const laneHeights = lanes.map((_, i) => toolbars[i] + Math.max(...inLane(i).map((k) => k.h)) * (1 + MARK_OVERHANG) + ROW);
		const laneTop = (i: number) => laneHeights.slice(0, i).reduce((t, v) => t + v, 0);
		for (const k of inRow) {
			const lane = laneOf.get(k)!;
			at.set(k, { x: extent(k).x, y: y + laneTop(lane) + toolbars[lane] + (laneHeights[lane] - toolbars[lane]) / 2 });
		}
		const h = Math.max(laneTop(lanes.length), (NODE_H + ROW_GAP) * scale);
		rows.push({ firm: rowNames[c], y, h });
		y += h + PADDING;
	}
	const w = Math.max(columns ? photoSize + PADDING + columnWidths.reduce((t, v) => t + v, 0) : xOf(end), ...[...at].map(([k, { x }]) => x + k.w / 2)) + PADDING;
	family.w = Math.max(family.w, w);
	const named = columns ? 'set with' : 'age';
	return { kind: 'grid', scale, w: family.w, h: y, rows, times, xOf, at, columns: !!columns, named };
};
