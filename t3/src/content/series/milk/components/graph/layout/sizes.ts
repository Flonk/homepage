import { STEP_FONT, NODE_H, RADIUS, PICTURE_GAP, sizeOf, headLength, MILK, STRAND, type Node } from '../client/base';
import { ARROW_LEAST, CARD_SIZE, FAME, FAME_TOP_10, FAME_TOP_50, SIZE_EXPONENT, STANDING } from '../settings';
import type { ProductTree, NodeSizes, LayoutOptions } from './types';

const LEAST_WITHIN = 0.3;
export const measureNodeSizes = ({ root, nodes, byId, parent, childrenOf, productChildrenOf }: ProductTree, opts: LayoutOptions = {}): NodeSizes => {
	const madeFrom = new Map<Node, number>();
	const countMadeFrom = (n: Node): number => {
		const v = childrenOf(n).reduce((s, k) => s + (k.hub ? 0 : 1) + countMadeFrom(k), 0);
		madeFrom.set(n, v);
		return v;
	};
	countMadeFrom(root);

	const timesLinked = new Map<Node, number>();
	for (const n of nodes) if (n.link) timesLinked.set(byId.get(n.link)!, (timesLinked.get(byId.get(n.link)!) ?? 0) + 1);
	const siblingsOf = (n: Node) => productChildrenOf(parent.get(n)!).filter((k) => k !== n && !k.link);
	const asBigAsLinked = (n: Node, of: (n: Node) => number) => Math.min(of(byId.get(n.link!)!), Math.max(...siblingsOf(n).map(of), 0) || Infinity);
	const treeScale = (n: Node): number =>
		n.link
			? asBigAsLinked(n, treeScale)
			: sizedBy.has(n)
				? Math.max(LEAST_WITHIN, madeFrom.get(n)! ** SIZE_EXPONENT)
				: sizeOf(madeFrom.get(n)! + (timesLinked.get(n) ?? 0)) * (n === root ? MILK : 1);
	const famed = (rank: number) => FAME * (rank <= 10 ? FAME_TOP_10 : rank <= 50 ? FAME_TOP_50 : 1);
	const ownScale = (n: Node): number => treeScale(n) * (n.fame ? famed(n.fame) : n.standing ? STANDING[n.standing] : 1) * (sizedBy.has(n) ? 1 : within(n));
	const cardChainFont = (n: Node) => STEP_FONT * CARD_SIZE * ownScale(n) * (n.example ? 0.5 : 0.35);

	const lineWeight = new Map<Node, number>();
	const weighLine = (n: Node): number => {
		const v = n.link ? asBigAsLinked(n, weighLine) : (n.hub ? 0 : 1) + childrenOf(n).reduce((sum, k) => sum + weighLine(k), 0);
		lineWeight.set(n, v);
		return v;
	};
	weighLine(root);

	const shareOf = (n: Node): number | undefined => {
		if (!n.hub) return n.production?.partial ? undefined : n.production?.percent;
		const shares = productChildrenOf(n).map(shareOf);
		return shares.every((v) => v !== undefined) ? shares.reduce((t, v) => t! + v!, 0) : undefined;
	};
	const sizedBy = new Map<Node, number>();
	const scaleBy = (n: Node, f: number) => {
		sizedBy.set(n, f);
		lineWeight.set(n, lineWeight.get(n)! * f);
		madeFrom.set(n, madeFrom.get(n)! * f);
	};
	const allMilk = opts.allMilk ?? lineWeight.get(root)!;
	const shareOut = (p: Node) => {
		const kids = productChildrenOf(p);
		if (kids.length && kids.every((k) => shareOf(k) !== undefined)) {
			const giveShare = (k: Node) => {
				if (!k.hub) return scaleBy(k, ((k.production!.percent / 100) * allMilk) / lineWeight.get(k)!);
				const theirs = productChildrenOf(k);
				theirs.forEach(giveShare);
				lineWeight.set(k, theirs.reduce((t, g) => t + lineWeight.get(g)!, 0));
			};
			kids.forEach(giveShare);
		} else
			for (const k of kids) if (k.table && !k.hub && shareOf(k) !== undefined) scaleBy(k, ((k.production!.percent / 100) * allMilk) / lineWeight.get(k)!);
		for (const k of kids) shareOut(k);
	};
	shareOut(root);

	const level = new Map<Node, number>([[root, 1]]);
	const mostTable = Math.max(0, ...[...sizedBy.keys()].filter((k) => k.table).map((k) => lineWeight.get(k)!));
	const setLevels = (n: Node) => {
		const kids = childrenOf(n);
		const sized = kids.filter((k) => sizedBy.has(k));
		const siblingsMost = Math.max(0, ...sized.map((k) => lineWeight.get(k)!));
		for (const k of kids) {
			const most = k.table ? mostTable : siblingsMost;
			level.set(k, sizedBy.has(k) && most ? Math.max(LEAST_WITHIN, Math.sqrt(lineWeight.get(k)! / most)) : level.get(n)!);
			setLevels(k);
		}
	};
	setLevels(root);
	const within = (n: Node) => level.get(parent.get(n) ?? root) ?? 1;

	const inPanel = (n: Node) => n.example && !!parent.get(n)?.panel;
	const leastWeight = (n: Node) => (n === root || inPanel(n) ? 0 : (ARROW_LEAST / STRAND) * within(n));
	const thickenToLeast = (n: Node): number => {
		let grew = childrenOf(n).reduce((t, k) => t + thickenToLeast(k), 0);
		let v = lineWeight.get(n)! + grew;
		if (v < leastWeight(n)) {
			const short = leastWeight(n) - v;
			grew += short;
			v = leastWeight(n);
			if (n.hub) {
				const kids = childrenOf(n);
				const out = kids.reduce((t, k) => t + lineWeight.get(k)!, 0);
				for (const k of kids) lineWeight.set(k, lineWeight.get(k)! + short * (out ? lineWeight.get(k)! / out : 1 / kids.length));
			}
		}
		lineWeight.set(n, v);
		return grew;
	};
	thickenToLeast(root);
	const settleBranchPoints = (n: Node): number => {
		const kids = childrenOf(n).map(settleBranchPoints);
		if (n.hub) lineWeight.set(n, kids.reduce((t, v) => t + v, 0));
		return lineWeight.get(n)!;
	};
	settleBranchPoints(root);

	const lineWidth = (n: Node) => STRAND * lineWeight.get(n)!;
	const thickness = (n: Node) => (n.table ? 2 : 1);
	const widthOut = (n: Node) => childrenOf(n).reduce((t, k) => t + (inPanel(k) ? 0 : lineWidth(k)), 0);
	const scaleOf = (n: Node): number =>
		n.hub ? ownScale(n) : Math.max(ownScale(n), widthOut(n) / (NODE_H * thickness(n) - 2 * RADIUS));
	const pillHeight = (n: Node) => NODE_H * scaleOf(n) * thickness(n);
	const photoSize = pillHeight;
	return {
		scaleOf,
		lineWeight,
		lineWidth,
		arrowheadLength: (n) => headLength(lineWidth(n)),
		cardChainFont,
		milkRadius: opts.milkRadius ?? 1.5 * (NODE_H / 2) * scaleOf(root),
		allMilk,
		photoSize,
		pillHeight,
		thickness,
		photoRoom: (n) => (n.image ? photoSize(n) + PICTURE_GAP * scaleOf(n) : 0),
		pillCornerRadius: (n) => RADIUS * scaleOf(n),
		pillRimWidth: (n) => Math.min(1, scaleOf(n)),
		inner: (n) => level.get(n) ?? 1,
	};
};
