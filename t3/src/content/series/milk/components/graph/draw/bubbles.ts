import { BUBBLE } from '../settings';
import { bubbleKindsOf, toolbarOf } from '../toolbar';
import type { Bubble, Drawing } from './types';

// A bubble's box, wide and tall, and its tail (see BUBBLE in settings.ts).
export const BUBBLE_W = BUBBLE.w;
export const BUBBLE_H = BUBBLE.h;
export const BUBBLE_TAIL = BUBBLE.tail;

/* The speech bubbles over the picture, each opening an overlay (see
   overlay.ts): on a pill, in its toolbar's "read more" section (see
   toolbar.ts), a Wikipedia one where it has its own article there, else a
   Claude one where something is said of it, and the T3 one of its story
   after it. */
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
