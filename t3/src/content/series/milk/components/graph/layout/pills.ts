import { NODE_H, PAD_X, FONT, LINK_ROOM, unitPx, RULER_END, MONO, ROOT_WORD, measure, rulerLead } from '../client/base';
import type { ProductTree, NodeSizes, RulerAndPanelContents, PillMeasures } from './types';

export const measurePills = (
	{ root, nodes }: ProductTree,
	{ scaleOf, milkRadius, photoRoom, pillHeight, thickness }: NodeSizes,
	{ hungUnderRuler, listsByValue }: RulerAndPanelContents,
): PillMeasures => {
	const nodesWithPills = nodes.filter((n) => !n.hub);
	for (const d of nodesWithPills) {
		if (d === root) {
			d.w = d.h = milkRadius * 2;
			continue;
		}
		d.w = (measure(d.label, FONT * scaleOf(d), '400', MONO()) + 2 * PAD_X * scaleOf(d)) * thickness(d);
		d.h = pillHeight(d);
		d.w += photoRoom(d);
		if (d.link) d.w += LINK_ROOM * scaleOf(d);
		if (d.scale) d.w = Math.max(d.w, photoRoom(d) + d.scale.to * unitPx(d.scale) + RULER_END, photoRoom(d) + rulerLead(d.scale) + d.scale.to * unitPx(d.scale) + RULER_END / 2);
	}
	for (const ruler of hungUnderRuler.keys())
		for (const list of listsByValue(ruler).values()) {
			const widest = Math.max(...list.map((k) => k.w));
			for (const k of list) k.w = widest;
		}
	const milkLabel = root.label.toUpperCase();
	const milkLabelFont = (FONT * scaleOf(root) * ROOT_WORD * 2 * milkRadius) / measure(milkLabel, FONT * scaleOf(root), '700');
	return { nodesWithPills, milkLabel, milkLabelFont };
};
