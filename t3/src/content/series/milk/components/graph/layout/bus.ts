import { CORNER, headLength, type Node } from '../client/base';
import type { StepLabelSizes } from './types';

export const BUS_LEAST = 3;
export const clearBelowBus = new WeakMap<Node, number>();
const BUS_ROWS = 3;
const TRIM = 0.1;
export const ripening = (cheeses: Node[]) => {
	const days = cheeses.flatMap((k) => (k.axes ? [(k.axes.days[0] + k.axes.days[1]) / 2] : [])).sort((a, b) => a - b);
	const cut = Math.floor(days.length * TRIM);
	const kept = days.slice(cut, days.length - cut);
	return kept.length ? kept.reduce((t, d) => t + d, 0) / kept.length : 0;
};

export const busGeometry = (p: Node, tables: Node[], lineWidth: (n: Node) => number, labelHeight: (n: Node) => number, straightRun: number) => {
	const rows: Node[][] = [];
	const first = Math.min(tables.length, Math.ceil(tables.length / BUS_ROWS + (BUS_ROWS - 1) / 2));
	rows.push(tables.slice(0, first));
	const rest = tables.length - first;
	const others = Math.min(BUS_ROWS - 1, rest);
	for (let i = 0, at = first; i < others; i++) {
		const n = Math.floor(rest / others) + (i >= others - (rest % others) ? 1 : 0);
		rows.push(tables.slice(at, (at += n)));
	}
	const widthOf = (ks: Node[]) => ks.reduce((t, k) => t + lineWidth(k), 0);
	const width = widthOf(tables);
	const x = p.x + p.w / 2 + straightRun + CORNER + width / 2;
	const offset = new Map<Node, number>();
	let before = 0;
	for (const k of [...rows].reverse().flat()) {
		offset.set(k, width / 2 - before - lineWidth(k) / 2);
		before += lineWidth(k);
	}
	const rowOffset = new Map<Node, number>();
	for (const row of rows) {
		let under = 0;
		for (const k of row) {
			rowOffset.set(k, widthOf(row) / 2 - under - lineWidth(k) / 2);
			under += lineWidth(k);
		}
	}
	const rowOf = (k: Node) => rows.find((row) => row.includes(k))!;
	const drop = (row: Node[]) => Math.max(...row.map((k) => Math.max(headLength(lineWidth(k)) + lineWidth(k) + 2 * CORNER, labelHeight(k))));
	const middleY = (row: Node[]) => Math.min(...row.map((k) => k.y - k.h / 2)) - drop(row) - Math.max(0, ...row.map((k) => clearBelowBus.get(k) ?? 0)) - widthOf(row) / 2;
	return { width, x, rows, widthOf, offset, rowOffset, rowOf, drop, middleY };
};

export const labelRoom = (labels: StepLabelSizes) => (k: Node) => (k.step ? labels.stepLabelFont(k) * 1.6 + labels.extraLabelHeight(k) : 0);
