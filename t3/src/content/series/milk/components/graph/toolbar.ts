import { measure, type Node } from './client/base';
import type { Box } from './layout';
import { BUBBLE } from './settings';

export type BubbleKind = 't3' | 'wikipedia' | 'claude';
export type SectionKind = 'read' | 'local' | 'made';
type Item = { box: Box; i: number };
type Section = { kind: SectionKind; header: string; items: Item[]; x0: number; x1: number; captioned: boolean };

const SECTIONS: Record<SectionKind, { header: string; wide: number; captioned: boolean }> = {
	read: { header: 'READ MORE', wide: BUBBLE.w, captioned: false },
	local: { header: 'LOCAL TO', wide: (BUBBLE.h * 4) / 3, captioned: true },
	made: { header: 'MADE FROM', wide: BUBBLE.h, captioned: true },
};
export const FLAG_W = SECTIONS.local.wide;

export const bubbleKindsOf = (n: Node): BubbleKind[] => {
	const kinds: BubbleKind[] = [];
	if (n.wikipedia) kinds.push('wikipedia');
	else if (n.about) kinds.push('claude');
	if (n.story) kinds.push('t3');
	return kinds;
};
const countsOf = (n: Node): [SectionKind, number][] =>
	(
		[
			['read', bubbleKindsOf(n).length],
			['local', n.regions?.length ?? 0],
			['made', n.beasts?.length ?? 0],
		] as [SectionKind, number][]
	).filter(([, count]) => count > 0);
const hasAny = (n: Node) => !!(n.wikipedia || n.about || n.story || n.regions?.length || n.beasts?.length);
const hasCaptions = (n: Node) => !!(n.regions?.length || n.beasts?.length);

export const toolbarHeight = (n: Node) => (hasAny(n) ? n.h * BUBBLE.r * (BUBBLE.h + BUBBLE.tail + BUBBLE.clear + BUBBLE.header + (hasCaptions(n) ? BUBBLE.names : 0)) : 0);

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

export const toolbarOverhang = (n: Node) => Math.max(0, ...toolbarOf(n).sections.map((s) => n.x - n.w / 2 - s.x0));
