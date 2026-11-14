import type { Node } from '../client/base';
import type { Box } from './types';
import { toolbarHeight } from '../toolbar';

export const group = <K, V>(into: Map<K, V[]>, key: K, value: V) => {
	const list = into.get(key);
	if (list) list.push(value);
	else into.set(key, [value]);
};

export const pillBox = (n: Node): Box => ({ x0: n.x - n.w / 2, x1: n.x + n.w / 2, y0: -n.h / 2 - toolbarHeight(n), y1: n.h / 2, margin: n.h / 2 });
export const moved = (b: Box, dy: number): Box => ({ ...b, y0: b.y0 + dy, y1: b.y1 + dy });
export const gap = (a: Box, b: Box, least: number) => Math.max(least, a.margin ?? 0, b.margin ?? 0);
