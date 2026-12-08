import type { Node, Arrow, Graph } from '../client/base';
import type { Box, GraphLayout } from '../layout';
import type { Hero } from '../layout/types';
import type { Pen } from '../render/canvas';
import type { Selection } from 'd3-selection';
import type { Transition } from 'd3-transition';
import type { ZoomBehavior, ZoomTransform } from 'd3-zoom';

export interface Drawing {
	figure: HTMLElement;
	signal: AbortSignal;
	data: Graph;
	filtered: boolean;
	layout: GraphLayout;
	bubbles: Bubble[];
	viewport: Viewport;
	appearance: Appearance;
	highlight: Highlight;
	pillPainter: PillPainter;
	heroPainter: HeroPainter;
	markPainter: MarkPainter;
	panelPainter: PanelPainter;
	sprites: SpriteCache;
	frames: FramePainter;
	pointer: Pointer;
	camera: Camera;
	search: Search;
	selector: Selector;
	overlay: Overlay;
	cheeseList: CheeseList;
	tour?: Tour;
}

export interface Tour {
	opensAt(n: Node): boolean;
	follow(): void;
	glowing(): Node | null;
}

export interface CheeseList {
	paint(g: Pen, s: number, view: Box): void;
	toggleAt(x: number, y: number): boolean;
	covers(x: number, y: number): boolean;
	canScroll(x: number, y: number, dy: number): boolean;
	scrollAt(x: number, y: number, dy: number): boolean;
	bubbleAt(x: number, y: number): Bubble | null;
	isOpen(type: Node): boolean;
	reveal(type: Node, id: string): Node | null;
}

export type ScreenPoint = readonly [number, number];
export type PicturePoint = { x: number; y: number };

export interface Viewport {
	canvas: HTMLCanvasElement;
	canvasSelection: Selection<HTMLCanvasElement, unknown, null, undefined>;
	ctx: CanvasRenderingContext2D;
	paneWidth: number;
	paneHeight: number;
	pixelRatio: number;
	framedBox: { x: number; y: number; width: number; height: number };
	fitScale: number;
	fitOffsetX: number;
	fitOffsetY: number;
	zoom: ZoomTransform;
	refit(): void;
	screenScale(): number;
	pictureToScreen(x: number, y: number): ScreenPoint;
	screenToPicture(sx: number, sy: number): PicturePoint;
	zoomCentredOn(x: number, y: number, k: number, cx?: number, cy?: number): ZoomTransform;
}

export type Colours = {
	pill: string;
	rim: string;
	line: string;
	lit: string;
	litLine: string;
	text: string;
	dim: string;
	ground: string;
	accent: string;
	names: string;
	milk: string;
	unsure: string;
	land: string;
	tableEdge: string;
	panel: string;
	grid: string;
};

export interface Appearance {
	colours: Colours;
	imageOf(src: string): HTMLImageElement | null;
	milkTextures: string[];
	texturePattern(texture: string): CanvasPattern | null;
}

export interface Highlight {
	selected: Node | null;
	selectedStep: Node | null;
	inkedStep: Node | null;
	litArrows: Set<Arrow>;
	lightArrowsOf(n: Node | null): void;
	inkStep(n: Node | null): void;
	drawingPlain: boolean;
	drawPlain(draw: () => void): void;
}

export type Painter = (g: Pen, n: Node, s: number) => boolean;

export interface PillPainter {
	drawPill: Painter;
	drawMilk(g: Pen, milk: Node, s: number): void;
	drawStepLabel: Painter;
	drawCardChain: Painter;
	drawLine(g: Pen, x0: number, y0: number, x1: number, y1: number, width: number, colour: string): void;
	drawCaption(g: Pen, text: string, x: number, y: number, k?: number): void;
}

export interface HeroPainter {
	drawHero(g: Pen, h: Hero, s: number): boolean;
	heroAt(x: number, y: number): Hero | null;
}

export type Remark = { node: Node; kind: 'unsure'; text: string; r: number; x: number; y: number };
export type Spot = { r: number; x: number; y: number };

export interface MarkPainter {
	flagSpots(n: Node): (Box & { country: string })[];
	animalSpots(n: Node): (Box & { emoji: string })[];
	remarksOf(n: Node): Remark[];
	sealSpot(n: Node): Spot;
	sameRemark(a: Remark | null, b: Remark | null): boolean;
	markRowBox(spots: Spot[], below: number): Box;
	drawFlags: Painter;
	drawToolbar: Painter;
	drawAnimals: Painter;
	drawRemarks: Painter;
	drawSeal: Painter;
	drawSealTails: Painter;
	drawBubble(g: Pen, b: Bubble, s: number): boolean;
	drawDisc(g: Pen, x: number, y: number, r: number, fill: string, s: number): void;
	drawDiscRim(g: Pen, n: Node, x: number, y: number, r: number): void;
}


export interface PanelPainter {
	drawPanel: Painter;
}

export type Sprite = { key: string; box: Box; draw: (g: Pen, s: number) => boolean | void };

export interface SpriteCache {
	zoomLevelOf(s: number): number;
	offscreenCanvas(w: number, h: number, k: number, x0: number, y0: number): { canvas: OffscreenCanvas; g: OffscreenCanvasRenderingContext2D };
	allSprites(): Sprite[];
	pillSpritesOf(nodes: Node[]): Sprite[];
}

export interface FramePainter {
	paintNow(): void;
	requestPaint(): void;
	sizeToPane(): void;
	resizeObserver: ResizeObserver;
	moving: boolean;
	buildOverview(): void;
}

export interface Tiles {
	paint(g: Pen, s: number, view: Box): void;
	forget(): void;
}

export type Hit = { pill: Node | null; step: Node | null; hint: string; remark: Remark | null; bubble: Bubble | null };

export interface Pointer {
	hitTest(e: MouseEvent): Hit;
	showRemark(r: Remark | null, pin?: boolean): void;
	shownRemark: Remark | null;
	remarkPinned: boolean;
	hovered: { pill: Node | null; step: Node | null; bubble: Bubble | null };
	raised: Map<Bubble, number>;
}

export interface Camera {
	zoomBehavior: ZoomBehavior<HTMLCanvasElement, unknown>;
	glideTo(zoom: ZoomTransform, glide?: boolean): Transition<HTMLCanvasElement, unknown, null, undefined>;
	framing(nodes: Node[], least: number): ZoomTransform;
}

export interface Search {
	field: HTMLInputElement;
	displayName(n: Node): string;
	goTo(n: Node): void;
	zoomToRead(n: Node): ZoomTransform;
}

import type { BubbleKind } from '../toolbar';
export type { BubbleKind };
export type Bubble = { kind: BubbleKind; node: Node; r: number; box: Box };

export interface Overlay {
	shown: Bubble | null;
	open(b: Bubble): void;
	close(): void;
}

export interface Selector {
	select(n: Node | null): void;
	selectStep(n: Node): void;
	close(): void;
	focusOn(id: string | null, glide: boolean, to?: ZoomTransform): void;
	framingOf(n: Node | null): ZoomTransform;
}
