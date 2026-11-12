import { measure, type Node } from './client/base';
import type { Box } from './layout';
import { BUBBLE } from './settings';

/*
 * A pill's toolbar: a row over it, the layout keeping room for it (see
 * pillBox in layout/util.ts), of sections side by side, flush with the
 * pill's right end, right to left: what to read more of it, its bubbles;
 * where it is local to, its flags; what it is made from, its animals.
 * Each a header in small capitals over its items, in the middle of them,
 * and, for flags and animals, a caption under each: its country's name,
 * its milk's. All in a
 * radius r, a little more than a fifteenth of the pill's height (see
 * BUBBLE in settings.ts). The one place where everything in it goes, for
 * the layout and the drawing alike.
 */

export type BubbleKind = 't3' | 'wikipedia' | 'claude';
export type SectionKind = 'read' | 'local' | 'made';
export type Item = { box: Box; i: number };
export type Section = { kind: SectionKind; header: string; items: Item[]; x0: number; x1: number; captioned: boolean };

// Each kind's header, item width in r, and whether its items have captions under them.
const SECTIONS: Record<SectionKind, { header: string; wide: number; captioned: boolean }> = {
	read: { header: 'READ MORE', wide: BUBBLE.w, captioned: false },
	// A flag as wide as a flag is (4:3) for a bubble's height.
	local: { header: 'LOCAL TO', wide: (BUBBLE.h * 4) / 3, captioned: true },
	// An animal square.
	made: { header: 'MADE FROM', wide: BUBBLE.h, captioned: true },
};
export const FLAG_W = SECTIONS.local.wide;

/* A pill's bubbles: a Wikipedia one where it has its own article there,
   else a Claude one where something is said of it; and the T3 one of its
   story after it, once the page has said which have stories. */
export const bubbleKindsOf = (n: Node): BubbleKind[] => {
	const kinds: BubbleKind[] = [];
	if (n.wikipedia) kinds.push('wikipedia');
	else if (n.about) kinds.push('claude');
	if (n.story) kinds.push('t3');
	return kinds;
};
// How many items each section of a pill's toolbar has, right to left, the empty left out.
const countsOf = (n: Node): [SectionKind, number][] =>
	(
		[
			['read', bubbleKindsOf(n).length],
			['local', n.regions?.length ?? 0],
			['made', n.beasts?.length ?? 0],
		] as [SectionKind, number][]
	).filter(([, count]) => count > 0);
// Whether it has anything in its toolbar, before stories are known: what has a story has something said of it too.
const hasAny = (n: Node) => !!(n.wikipedia || n.about || n.story || n.regions?.length || n.beasts?.length);
const hasCaptions = (n: Node) => !!(n.regions?.length || n.beasts?.length);

// How high the toolbar over a pill is: its row and its tails; with anything in it, its headers over it; with flags or animals, their names under it.
export const toolbarHeight = (n: Node) => n.h * BUBBLE.r * (BUBBLE.h + BUBBLE.tail + BUBBLE.clear + (hasAny(n) ? BUBBLE.header : 0) + (hasCaptions(n) ? BUBBLE.names : 0));

/* Where everything in a pill's toolbar is, once the pill is placed: its
   radius, its row's top and bottom, and each section with its items'
   boxes, in the order its items are named, left to right. A section as
   wide as its items or its header, whichever is wider, its items in the
   middle under its header. */
export const toolbarOf = (n: Node) => {
	const r = n.h * BUBBLE.r;
	const y1 = n.y - n.h / 2 - r * (BUBBLE.tail + BUBBLE.clear + (hasCaptions(n) ? BUBBLE.names : 0));
	const y0 = y1 - r * BUBBLE.h;
	const gap = r * BUBBLE.between;
	let right = n.x + n.w / 2;
	const sections: Section[] = [];
	for (const [kind, count] of countsOf(n)) {
		const { header, wide, captioned } = SECTIONS[kind];
		const w = r * wide;
		const itemsWide = count * w + (count - 1) * gap;
		const across = Math.max(itemsWide, measure(header, r * BUBBLE.headerFont, '600'));
		const first = right - across + (across - itemsWide) / 2;
		const items = Array.from({ length: count }, (_, i) => {
			const x0 = first + i * (w + gap);
			return { box: { x0, x1: x0 + w, y0, y1 }, i };
		});
		sections.push({ kind, header, items, x0: right - across, x1: right, captioned });
		right -= across + r * BUBBLE.sectionGap;
	}
	return { r, y0, y1, sections, section: (kind: SectionKind) => sections.find((s) => s.kind === kind) };
};
