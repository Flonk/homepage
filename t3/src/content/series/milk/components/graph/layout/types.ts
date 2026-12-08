import type { Node, Arrow } from '../client/base';
import type { Strip } from '../render/Processing';
import type { Chip } from '../schema';

export type Point = [number, number];
export type Box = { x0: number; x1: number; y0: number; y1: number; own?: boolean; margin?: number };
export type Bounds = { x: number; y: number; width: number; height: number };

export interface ProductTree {
	root: Node;
	nodes: Node[];
	byId: Map<string, Node>;
	parent: Map<Node, Node>;
	children: Map<Node, Node[]>;
	childrenOf(n: Node): Node[];
	productChildrenOf(n: Node): Node[];
	isOrLeadsTo(n: Node, id: string): boolean;
	splitKeyOf: Map<string, string>;
	sharedStepPrefix(nodes: Node[]): string[];
}

export type Stand = { w: number; h: number; line: number; made: number };
export interface LayoutOptions {
	milkRadius?: number;
	inward?: boolean;
	stands?: Map<string, Stand>;
}

export interface NodeSizes {
	scaleOf(n: Node): number;
	lineWeight: Map<Node, number>;
	lineWidth(n: Node): number;
	arrowheadLength(n: Node): number;
	cardChainFont(n: Node): number;
	milkRadius: number;
	photoSize(n: Node): number;
	pillHeight(n: Node): number;
	thickness(n: Node): number;
	photoRoom(n: Node): number;
	pillCornerRadius(n: Node): number;
	pillRimWidth(n: Node): number;
}

export interface RulerAndPanelContents {
	hungUnderRuler: Map<Node, Node[]>;
	panelContents: Map<Node, Node[]>;
	busUnder: Map<Node, Node[]>;
	busAbove(n: Node): Node | null;
	panelContaining(n: Node): Node | null;
	rulerAbove(n: Node): Node | null;
	listsByValue(ruler: Node): Map<number, Node[]>;
}

export interface PillMeasures {
	nodesWithPills: Node[];
	milkLabel: string;
	milkLabelFont: number;
}

export interface StepLabelSizes {
	nodesWithStepLabel: Node[];
	nodesWithCardChain: Node[];
	stepLabelFont(n: Node): number;
	labelTextLines(n: Node): string[];
	extraLabelHeight(n: Node): number;
	stepLabelWidth: Map<Node, number>;
	cardsOf(n: Node): Chip[];
	cardChainLayout(n: Node): Strip;
	cardChainWidth(n: Node): number;
	cardChainHeight(n: Node): number;
	cardChainTop(n: Node): number;
	cardChainBottom(n: Node): number;
	labelClearance(n: Node): number;
}

export interface ParentToChildGaps {
	marginX(n: Node): number;
	pillToTrunk(n: Node): number;
	straightRun(n: Node): number;
	trunkHalfWidth(n: Node): number;
	busWidth(n: Node): number;
	trunkToChild(n: Node): number;
	rightEdge(n: Node): number;
	trunkX(n: Node): number;
	labelCentreX(n: Node, comeIn: number): number;
}

export interface TrunkStrands {
	strandYs(parent: Node): Map<Node, number>;
	strandSides(parent: Node): { slots: Map<Node, number>; up: Node[]; down: Node[] };
	jogTooShort(n: Node, by: number): boolean;
	jogNegligible(n: Node, by: number): boolean;
	isLevel(by: number): boolean;
}

export interface RulerLists {
	rulerBottom(ruler: Node): number;
	rulerTickX(ruler: Node, value: number): number;
	hungY: Map<Node, number>;
	listTopY: Map<Node, number>;
	hangUnder(ruler: Node): void;
}

export type Panel = {
	kind: 'grid';
	scale: number;
	w: number;
	h: number;
	rows: { firm: string; y: number; h: number }[];
	times: [number, string][];
	xOf: (days: number) => number;
	columns?: boolean;
	named?: string;
	at: Map<Node, { x: number; y: number }>;
};
export interface CheesePanels {
	panels: Map<Node, Panel>;
	panelBoxRelative(family: Node): Box;
	panelBox(family: Node): Box;
}

export type TrunkStrand = { y: number; turnX: number; peelX: number; bends: number[]; angle: number };
export type ArrowRoute = { points: Point[]; bends: number[] };

export interface ArrowPaths {
	arrows: Arrow[];
	clickableArrows: Arrow[];
	hasStepDetails(n: Node): boolean;
	strands: Map<Node, TrunkStrand>;
	routeOf(target: Node): ArrowRoute;
	arrowOutline: Map<Arrow, Path2D>;
	arrowCentreLine: Map<Arrow, Path2D>;
	arrowBox: Map<Arrow, Box>;
}

export type CardChainPlacement = { font: number; left: number; top: number; height: number; strip: Strip | null; area: Box };

export interface StepLabelPlacement {
	lastLegY(n: Node): number;
	stepLabelX(n: Node): number;
	stepLabelLines(n: Node): { said: string; y: number }[];
	stepLabelBox(n: Node): Box;
	cardChainOf(n: Node): CardChainPlacement;
}

export type Hero = { x: number; y: number; r: number; cheese: Node; family: Node };

export interface GraphLayout {
	root: Node;
	nodes: Node[];
	parent: Map<Node, Node>;
	children: Map<Node, Node[]>;
	panelContents: Map<Node, Node[]>;
	panelContaining(n: Node): Node | null;
	rulerTickX(ruler: Node, value: number): number;

	nodesWithPills: Node[];
	milkLabel: string;
	milkLabelFont: number;
	milkRadius: number;
	scaleOf(n: Node): number;
	photoSize(n: Node): number;
	thickness(n: Node): number;
	pillCornerRadius(n: Node): number;
	pillRimWidth(n: Node): number;
	pillShadowBox(n: Node): Box;

	nodesWithStepLabel: Node[];
	nodesWithCardChain: Node[];
	hasStepLabel(n: Node): boolean;
	hasCardChain(n: Node): boolean;
	stepLabelFont(n: Node): number;
	stepLabelX(n: Node): number;
	lastLegY(n: Node): number;
	stepLabelLines(n: Node): { said: string; y: number }[];
	stepLabelBox(n: Node): Box;
	cardChainOf(n: Node): CardChainPlacement;

	panels: Map<Node, Panel>;
	panelBox(family: Node): Box;

	arrows: Arrow[];
	clickableArrows: Arrow[];
	hasStepDetails(n: Node): boolean;
	arrowOutline: Map<Arrow, Path2D>;
	arrowCentreLine: Map<Arrow, Path2D>;
	arrowBox: Map<Arrow, Box>;

	bounds: Bounds;
	inventory: Inventory | null;
	heroes: Hero[];
}

export type InventoryCell = { box: Box; said: string; tray?: true };
export interface Inventory {
	box: Box;
	cells: InventoryCell[];
	captionFont: number;
	has(n: Node): boolean;
}
