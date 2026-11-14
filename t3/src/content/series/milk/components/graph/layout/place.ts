import { APART, type Node } from '../client/base';
import type {
	ProductTree,
	NodeSizes,
	StepLabelSizes,
	ParentToChildGaps,
	TrunkStrands,
	RulerAndPanelContents,
	RulerLists,
	CheesePanels,
} from './types';
import { branchPacker } from './packing';
import { strandStraightener } from './straighten';

export interface PlacementInputs {
	tree: ProductTree;
	sizes: NodeSizes;
	labels: StepLabelSizes;
	gaps: ParentToChildGaps;
	strands: TrunkStrands;
	contents: RulerAndPanelContents;
	rulers: RulerLists;
	panels: CheesePanels;
}

export const placeNodes = (inputs: PlacementInputs): Map<Node, number> => {
	const { root } = inputs.tree;
	const { lineWidth } = inputs.sizes;
	const { trunkHalfWidth } = inputs.gaps;
	const { strandYs, jogNegligible } = inputs.strands;
	const comeInBy = new Map<Node, number>();
	const { placeAcross, packAll } = branchPacker(inputs, comeInBy);
	const { withAllUnder, footprint, squareAll } = strandStraightener(inputs, comeInBy);

	const wantedComeIn = () => {
		const want = new Map<Node, number>();
		const visit = (p: Node) => {
			const at = strandYs(p);
			const kids = [...at.keys()];
			const half = trunkHalfWidth(p);
			const clearOfTrunkBand = (n: Node) => {
				const boxes = withAllUnder(n).flatMap((m) => footprint(m));
				return Math.max(...boxes.map((b) => b.y1)) + APART < p.y - half || Math.min(...boxes.map((b) => b.y0)) - APART > p.y + half;
			};
			const above = kids.filter((k) => k.y < at.get(k)!);
			const below = kids.filter((k) => k.y >= at.get(k)!).reverse();
			for (const side of [above, below]) {
				let past = 0;
				for (const k of side) {
					const by = 2 * half - past - lineWidth(k);
					past += lineWidth(k);
					if (by > 0 && !jogNegligible(k, k.y - at.get(k)!) && clearOfTrunkBand(k)) want.set(k, by);
				}
			}
			for (const k of kids) visit(k);
		};
		visit(root);
		return want;
	};
	const placeAll = () => {
		root.x = 0;
		placeAcross(root);
		packAll();
		root.y = 0;
		squareAll();
	};
	placeAll();
	for (const [k, by] of wantedComeIn()) comeInBy.set(k, by);
	placeAll();
	const want = wantedComeIn();
	for (const [k, by] of [...comeInBy]) {
		const back = by - (want.get(k) ?? 0);
		if (back <= 0) continue;
		for (const n of withAllUnder(k)) n.x += back;
		if (by - back > 0) comeInBy.set(k, by - back);
		else comeInBy.delete(k);
	}
	return comeInBy;
};
