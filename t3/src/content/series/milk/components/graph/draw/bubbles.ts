import { BUBBLE } from '../settings';
import { bubbleKindsOf, toolbarOf } from '../toolbar';
import type { Bubble, Drawing } from './types';

export const BUBBLE_W = BUBBLE.w;
export const BUBBLE_H = BUBBLE.h;
export const BUBBLE_TAIL = BUBBLE.tail;

export const makeBubbles = (G: Drawing): Bubble[] => {
	const { layout } = G;
	return layout.nodesWithPills
		.filter((n) => n !== layout.root)
		.flatMap((n) => {
			const toolbar = toolbarOf(n);
			const kinds = bubbleKindsOf(n);
			return (toolbar.section('read')?.items ?? []).map(({ box, i }) => ({ kind: kinds[i], node: n, r: toolbar.r, box }));
		});
};
