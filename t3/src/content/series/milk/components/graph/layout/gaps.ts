import { GAP_X, STEP_PAD, CORNER, type Node } from '../client/base';
import type { ProductTree, NodeSizes, StepLabelSizes, ParentToChildGaps, TrunkStrands, RulerAndPanelContents } from './types';

const LEAST_STRAIGHT_RUN = 0.5;

export const measureParentToChildGaps = (
	{ root, nodes, parent, childrenOf }: ProductTree,
	{ scaleOf, lineWidth, arrowheadLength, milkRadius }: NodeSizes,
	{ stepLabelWidth, cardChainWidth }: StepLabelSizes,
	{ busUnder }: RulerAndPanelContents,
): ParentToChildGaps => {
	const busWidth = (n: Node) => (busUnder.get(n) ?? []).reduce((sum, k) => sum + lineWidth(k), 0);
	const marginX = (n: Node) => (GAP_X / 2) * Math.sqrt(scaleOf(n));
	const straightRun = (n: Node) => (n === root ? milkRadius : n.hub ? GAP_X / 4 : Math.max(marginX(n), LEAST_STRAIGHT_RUN * n.h));
	const pillToTrunk = (n: Node) => straightRun(n) + (busUnder.has(n) ? busWidth(n) + CORNER : 0);
	const trunkHalfWidth = (n: Node) => childrenOf(n).reduce((sum, k) => sum + lineWidth(k), 0) / 2;
	const roomForLabel = (k: Node) =>
		Math.max(marginX(k), Math.max(stepLabelWidth.get(k) ?? 0, cardChainWidth(k)) + 2 * STEP_PAD * scaleOf(k) + arrowheadLength(k));
	const sizeClass = (k: Node) => `${parent.get(k)!.id} ${scaleOf(k)}`;
	const widestOfClass = new Map<string, number>();
	for (const k of nodes) if (k !== root) widestOfClass.set(sizeClass(k), Math.max(widestOfClass.get(sizeClass(k)) ?? 0, roomForLabel(k)));
	const rightEdge = (n: Node) => n.x + n.w / 2;
	const trunkX = (n: Node) => rightEdge(n) + pillToTrunk(n) + trunkHalfWidth(n);
	return {
		marginX,
		pillToTrunk,
		straightRun,
		trunkHalfWidth,
		busWidth,
		trunkToChild: (k) => widestOfClass.get(sizeClass(k))!,
		rightEdge,
		trunkX,
		labelCentreX: (n, comeIn) => {
			const p = parent.get(n)!;
			return (trunkX(p) + trunkHalfWidth(p) - comeIn + n.x - n.w / 2 - (n.hub ? 0 : arrowheadLength(n))) / 2;
		},
	};
};

export const nestedBend = (inner: number, before: number, width: number) => inner + (before + width) / 2;

export const trunkStrands = ({ childrenOf }: ProductTree, { lineWidth }: NodeSizes, { trunkHalfWidth, busWidth }: ParentToChildGaps): TrunkStrands => {
	const strandYs = (p: Node) => {
		let edge = p.y - trunkHalfWidth(p) - busWidth(p) / 2;
		return new Map(
			[...childrenOf(p)]
				.sort((a, b) => a.y - b.y)
				.map((k) => {
					edge += lineWidth(k);
					return [k, edge - lineWidth(k) / 2] as const;
				}),
		);
	};
	return {
		strandYs,
		strandSides: (p) => {
			const slots = strandYs(p);
			const kids = [...slots.keys()];
			return {
				slots,
				up: kids.filter((k) => k.y < slots.get(k)!),
				down: kids.filter((k) => k.y >= slots.get(k)!).reverse(),
			};
		},
		jogTooShort: (n, by) => Math.abs(by) < lineWidth(n) + 4 * CORNER,
		jogNegligible: (n, by) => Math.abs(by) < lineWidth(n),
		isLevel: (by) => Math.abs(by) < 0.5,
	};
};
