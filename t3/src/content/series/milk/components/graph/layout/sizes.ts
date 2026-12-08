import { STEP_FONT, NODE_H, RADIUS, PICTURE_GAP, sizeOf, headLength, MILK, STRAND, type Node } from '../client/base';
import { ARROW_GROWTH, ARROW_LEAST, EXAMPLE_WEIGHT, EXAMPLE_LEAST, CARD_SIZE, FAME, FAME_TOP_10, FAME_TOP_50, STANDING } from '../settings';
import type { ProductTree, NodeSizes, LayoutOptions } from './types';

export const measureNodeSizes = ({ root, nodes, byId, parent, childrenOf, productChildrenOf }: ProductTree, opts: LayoutOptions = {}): NodeSizes => {
	const madeFrom = new Map<Node, number>();
	const countMadeFrom = (n: Node): number => {
		const v = (opts.stands?.get(n.id)?.made ?? 0) + childrenOf(n).reduce((s, k) => s + (k.hub ? 0 : 1) + countMadeFrom(k), 0);
		madeFrom.set(n, v);
		return v;
	};
	countMadeFrom(root);

	const timesLinked = new Map<Node, number>();
	for (const n of nodes) if (n.link) timesLinked.set(byId.get(n.link)!, (timesLinked.get(byId.get(n.link)!) ?? 0) + 1);
	const siblingsOf = (n: Node) => productChildrenOf(parent.get(n)!).filter((k) => k !== n && !k.link);
	const asBigAsLinked = (n: Node, of: (n: Node) => number) => Math.min(of(byId.get(n.link!)!), Math.max(...siblingsOf(n).map(of), 0) || Infinity);
	const treeScale = (n: Node): number => (n.link ? asBigAsLinked(n, treeScale) : sizeOf(madeFrom.get(n)! + (timesLinked.get(n) ?? 0)) * (n === root ? MILK : 1));
	const famed = (rank: number) => FAME * (rank <= 10 ? FAME_TOP_10 : rank <= 50 ? FAME_TOP_50 : 1);
	const ownScale = (n: Node): number => treeScale(n) * (n.fame ? famed(n.fame) : n.standing ? STANDING[n.standing] : 1);
	const cardChainFont = (n: Node) => STEP_FONT * CARD_SIZE * ownScale(n) * (n.example ? 0.5 : 0.35);

	const lineWeight = new Map<Node, number>();
	const weighLine = (n: Node): number => {
		const v = n.link ? asBigAsLinked(n, weighLine) : (n.hub ? 0 : n.example ? EXAMPLE_WEIGHT : 1) + childrenOf(n).reduce((sum, k) => sum + weighLine(k), 0);
		lineWeight.set(n, v);
		return v;
	};
	weighLine(root);

	const inPanel = (n: Node) => n.example && !!parent.get(n)?.panel;
	const width = new Map<Node, number>();
	const measureWidth = (n: Node): number => {
		const out = childrenOf(n).reduce((t, k) => t + (inPanel(k) ? (measureWidth(k), 0) : measureWidth(k)), 0);
		const stand = opts.stands?.get(n.id);
		const own = stand ? stand.line : n.hub ? 0 : Math.max(n === root || inPanel(n) ? 0 : n.example ? EXAMPLE_LEAST : ARROW_LEAST, STRAND * lineWeight.get(n)! ** ARROW_GROWTH);
		const v = Math.max(own, out);
		width.set(n, v);
		return v;
	};
	measureWidth(root);

	const lineWidth = (n: Node) => width.get(n)!;
	const thickness = (n: Node) => (n.table ? 2 : 1);
	const widthOut = (n: Node) => childrenOf(n).reduce((t, k) => t + (inPanel(k) ? 0 : lineWidth(k)), 0);
	const fitScale = (n: Node): number =>
		n.hub ? ownScale(n) : Math.max(ownScale(n), widthOut(n) / (NODE_H * thickness(n) - 2 * RADIUS));
	const allChildren = new Map(nodes.map((n) => [n, [...childrenOf(n)]]));
	const shownChildren = (n: Node) => (allChildren.get(n) ?? []).filter((k) => !inPanel(k));
	const grown = new Map<Node, number>();
	const growing = new Set<Node>();
	const reach = (n: Node): number => (n.hub ? Math.max(0, ...shownChildren(n).map(reach)) : grow(n) * thickness(n));
	const grow = (n: Node): number => {
		const known = grown.get(n);
		if (known !== undefined) return known;
		if (growing.has(n)) return fitScale(n);
		growing.add(n);
		const own = n.link ? Math.max(fitScale(n), asBigAsLinked(n, grow)) : fitScale(n);
		const v = Math.max(own, ...shownChildren(n).map((k) => reach(k) / thickness(n)));
		growing.delete(n);
		grown.set(n, v);
		return v;
	};
	const scaleOf = (n: Node): number => (n.hub ? fitScale(n) : grow(n));
	const pillHeight = (n: Node) => NODE_H * scaleOf(n) * thickness(n);
	const photoSize = pillHeight;
	return {
		scaleOf,
		lineWeight,
		lineWidth,
		arrowheadLength: (n) => headLength(lineWidth(n)),
		cardChainFont,
		get milkRadius() {
			return opts.milkRadius ?? 1.5 * (NODE_H / 2) * scaleOf(root);
		},
		photoSize,
		pillHeight,
		thickness,
		photoRoom: (n) => (n.image ? photoSize(n) + PICTURE_GAP * scaleOf(n) : 0),
		pillCornerRadius: (n) => RADIUS * scaleOf(n),
		pillRimWidth: (n) => Math.min(1, scaleOf(n)),
	};
};
