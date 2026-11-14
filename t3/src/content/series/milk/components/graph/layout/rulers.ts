import { unitPx, DROP, TIER_GAP, SIDE_GAP, rulerLead, type Node } from '../client/base';
import type { NodeSizes, RulerAndPanelContents, RulerLists } from './types';
import { toolbarHeight } from '../toolbar';

const MOST_ROWS = 5;

export const hangUnderRulers = ({ photoRoom }: NodeSizes, { listsByValue }: RulerAndPanelContents): RulerLists => {
	const rulerBottom = (r: Node) => r.h / 2;
	const rulerTickX = (r: Node, v: number) => {
		const nought = Math.max(r.x + photoRoom(r) / 2 - (r.scale!.to / 2) * unitPx(r.scale!), r.x - r.w / 2 + photoRoom(r) + rulerLead(r.scale!));
		return nought + v * unitPx(r.scale!);
	};
	const hungY = new Map<Node, number>();
	const listTopY = new Map<Node, number>();
	const hangUnder = (r: Node) => {
		const lists = [...listsByValue(r)].sort(([a], [b]) => a - b).map(([v, ks]) => {
			const tick = rulerTickX(r, v);
			for (const k of ks) k.x = tick;
			const wide = ks[0].w;
			return { ks, tick, x0: tick - wide / 2, x1: tick + wide / 2, tall: ks.reduce((sum, k) => sum + toolbarHeight(k) + k.h, 0) };
		});
		type List = (typeof lists)[number];
		const meet = (a: List, b: List) => a.x1 + SIDE_GAP > b.x0 && b.x1 + SIDE_GAP > a.x0;
		const passesUnder = (a: List, b: List) => b.tick > a.x0 - 2 && b.tick < a.x1 + 2;
		const most = Math.min(lists.length, MOST_ROWS);
		const rowOf: number[] = [];
		let best: number[] = lists.map((_, i) => i);
		let bestCost = Infinity;
		const tryRows = (i: number, hidden: number, deepest: number, sum: number) => {
			const cost = hidden * 1e4 + deepest * 100 + sum;
			if (cost >= bestCost) return;
			if (i === lists.length) {
				[bestCost, best] = [cost, [...rowOf]];
				return;
			}
			for (let row = 0; row < most; row++) {
				let meets = false;
				let more = 0;
				for (let j = 0; j < i && !meets; j++) {
					if (rowOf[j] === row) meets = meet(lists[j], lists[i]);
					else if (rowOf[j] < row ? passesUnder(lists[j], lists[i]) : passesUnder(lists[i], lists[j])) more++;
				}
				if (meets) continue;
				rowOf[i] = row;
				tryRows(i + 1, hidden + more, Math.max(deepest, row), sum + row);
			}
		};
		tryRows(0, 0, 0, 0);
		const rows = Math.max(0, ...best) + 1;
		const tallest = Array.from({ length: rows }, (_, row) => Math.max(0, ...lists.filter((_, i) => best[i] === row).map((l) => l.tall)));
		const rowTop = tallest.map((_, row) => rulerBottom(r) + DROP + tallest.slice(0, row).reduce((sum, h) => sum + h + TIER_GAP, 0));
		lists.forEach(({ ks }, i) => {
			let y = rowTop[best[i]];
			for (const k of ks) {
				listTopY.set(k, rowTop[best[i]]);
				y += toolbarHeight(k);
				hungY.set(k, y + k.h / 2);
				y += k.h;
			}
		});
	};
	return { rulerBottom, rulerTickX, hungY, listTopY, hangUnder };
};
