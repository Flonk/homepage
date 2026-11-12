import type { Node, Arrow, Graph } from '../client/base';
import type { Box, GraphLayout } from '../layout';
import type { Pen } from '../render/canvas';
import type { Selection } from 'd3-selection';
import type { Transition } from 'd3-transition';
import type { ZoomBehavior, ZoomTransform } from 'd3-zoom';

/* A drawing of the graph on a canvas, and everything it takes to look
   round it. Each member below is made by one module of draw/ (see
   index.ts), in the order listed; a module may use those listed before
   it as it is made, and any of them once the drawing is running. */
export interface Drawing {
	figure: HTMLElement;
	// Aborted when the drawing is replaced or the page left: every listener and timer goes with it.
	signal: AbortSignal;
	data: Graph;
	// Only some animals' milks are shown: framed whole, not focused on the card's product.
	filtered: boolean;
	layout: GraphLayout;
	bubbles: Bubble[];
	viewport: Viewport;
	appearance: Appearance;
	highlight: Highlight;
	pillPainter: PillPainter;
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
}

/* A cheese type's table switched to the list of all its cheeses (see
   cheeseList.ts): drawn over the picture, its switch flipped by a tap,
   what is under it not to be pointed at, and scrolled by the wheel. */
export interface CheeseList {
	paint(g: Pen, s: number, view: Box): void;
	toggleAt(x: number, y: number): boolean;
	covers(x: number, y: number): boolean;
	// Whether it would move, scrolled so many screen pixels down there; and scrolled.
	canScroll(x: number, y: number, dy: number): boolean;
	scrollAt(x: number, y: number, dy: number): boolean;
	bubbleAt(x: number, y: number): Bubble | null;
	isOpen(type: Node): boolean;
	// Its list opened, scrolled so the cheese is in the middle of it, and it marked: the cheese as drawn there.
	reveal(type: Node, id: string): Node | null;
}

/* ---- Seeing it ---- */

// Screen point, in the pane's CSS pixels.
export type ScreenPoint = readonly [number, number];
// A point of the picture, in the layout's units.
export type PicturePoint = { x: number; y: number };

/* The canvas and where the picture is on it: fitted whole into the pane
   (fitScale and the offsets), then zoomed and panned (zoom). */
export interface Viewport {
	canvas: HTMLCanvasElement;
	canvasSelection: Selection<HTMLCanvasElement, unknown, null, undefined>;
	ctx: CanvasRenderingContext2D;
	paneWidth: number;
	paneHeight: number;
	// Device pixels to a CSS pixel.
	pixelRatio: number;
	// The whole picture, with a margin round it.
	framedBox: { x: number; y: number; width: number; height: number };
	fitScale: number;
	fitOffsetX: number;
	fitOffsetY: number;
	zoom: ZoomTransform;
	refit(): void;
	// Screen pixels to a unit of the picture, at the current zoom.
	screenScale(): number;
	pictureToScreen(x: number, y: number): ScreenPoint;
	screenToPicture(sx: number, sy: number): PicturePoint;
	// The zoom that puts picture point (x, y) at screen point (cx, cy), the pane's middle by default.
	zoomCentredOn(x: number, y: number, k: number, cx?: number, cy?: number): ZoomTransform;
}

// The colours the canvas draws in, read from the page's CSS custom properties.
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

// Colours, photographs and textures, as the page has them.
export interface Appearance {
	colours: Colours;
	// A photograph or flag, once it has loaded; asked for the first time, starts loading it.
	imageOf(src: string): HTMLImageElement | null;
	// Milk's texture layers, as the page's chrome has them, and each as a pattern once its tile has loaded.
	milkTextures: string[];
	texturePattern(texture: string): CanvasPattern | null;
}

/* What is picked out: the node selected (clicked, or found) or hovered,
   whose arrows in and out are lit; and the step label hovered or
   selected, drawn in the ink. */
export interface Highlight {
	selected: Node | null;
	selectedStep: Node | null;
	inkedStep: Node | null;
	litArrows: Set<Arrow>;
	// Lights every arrow into and out of it, through branch points; or none.
	lightArrowsOf(n: Node | null): void;
	inkStep(n: Node | null): void;
	// Draws as if nothing were picked out, for what is shared by every look (sprites, the overview).
	drawingPlain: boolean;
	drawPlain(draw: () => void): void;
}

/* ---- Painting ---- */

/* Each painter draws onto a canvas in the picture's units, at a screen
   scale of `s` pixels to a unit, leaving out words too small to read
   there. One that returns false was not drawn whole, as a photograph not
   yet loaded leaves it, and is not to be kept. */
export type Painter = (g: Pen, n: Node, s: number) => boolean;

export interface PillPainter {
	drawPill: Painter;
	drawMilk(g: Pen, milk: Node, s: number): void;
	drawStepLabel: Painter;
	drawCardChain: Painter;
	drawLine(g: Pen, x0: number, y0: number, x1: number, y1: number, width: number, colour: string): void;
	// Words in spaced small capitals, as a heading in a margin is.
	drawCaption(g: Pen, text: string, x: number, y: number, k?: number): void;
}

/* A round mark on a pill's corner that says something when pointed at:
   a remark, a guess about where it is placed. */
export type Remark = { node: Node; kind: 'unsure'; text: string; r: number; x: number; y: number };
// Where a round mark is, and how big.
export type Spot = { r: number; x: number; y: number };

// The marks on a pill's corners: flags, animals, remarks, a protected name's seal.
export interface MarkPainter {
	// A regional product's flags, in its toolbar.
	flagSpots(n: Node): (Box & { country: string })[];
	// The animals whose milk it is, in its toolbar.
	animalSpots(n: Node): (Box & { emoji: string })[];
	remarksOf(n: Node): Remark[];
	sealSpot(n: Node): Spot;
	sameRemark(a: Remark | null, b: Remark | null): boolean;
	// The box round a row of marks with their shadows, `below` of their size under them.
	markRowBox(spots: Spot[], below: number): Box;
	drawFlags: Painter;
	// A pill's toolbar's headers, over its sections.
	drawToolbar: Painter;
	drawAnimals: Painter;
	drawRemarks: Painter;
	drawSeal: Painter;
	drawSealTails: Painter;
	// A speech bubble, raised as far as it is (see Pointer's raised).
	drawBubble(g: Pen, b: Bubble, s: number): boolean;
	drawDisc(g: Pen, x: number, y: number, r: number, fill: string, s: number): void;
	drawDiscRim(g: Pen, n: Node, x: number, y: number, r: number): void;
}


// A family's panel under its pill: a ripening grid.
export interface PanelPainter {
	drawPanel: Painter;
}

/* A piece of the picture drawn once at a zoom, kept as a bitmap, and
   stamped from there each frame (see SpriteCache). `key` names how it
   looks, so a lit one is kept apart from an unlit one. */
export type Sprite = { key: string; box: Box; draw: (g: Pen, s: number) => boolean | void };

/* Sprites kept per zoom, a zoom to every doubling. */
export interface SpriteCache {
	// The zoom to a doubling that `s` is drawn at.
	zoomLevelOf(s: number): number;
	// A canvas of its own, w × h pixels, drawing the picture from (x0, y0) at k pixels to a unit.
	offscreenCanvas(w: number, h: number, k: number, x0: number, y0: number): { canvas: OffscreenCanvas; g: OffscreenCanvasRenderingContext2D };
	// Every sprite, in the order drawn: panels, step labels, card chains, pills and their marks, bubbles.
	allSprites(): Sprite[];
	// A pill's sprites: the pill, its flags, its remarks, its animals and its seal.
	pillSpritesOf(nodes: Node[]): Sprite[];
}

// Painting a frame, and keeping up with the pane.
export interface FramePainter {
	paintNow(): void;
	// Paints on the next frame, however many times it is asked in this one.
	requestPaint(): void;
	sizeToPane(): void;
	resizeObserver: ResizeObserver;
	// While the picture moves, no tile is drawn: drawing one takes longer than a frame has.
	moving: boolean;
	// Draws the whole picture into one image, for zoomed far out, when there is time.
	buildOverview(): void;
}

// The picture cut into tiles at each zoom, drawn once and stamped (see tiles.ts).
export interface Tiles {
	// What is in `view` at zoom `s`, from its tiles or what stands in for them; those missing drawn when there is time.
	paint(g: Pen, s: number, view: Box): void;
	// Every tile let go, as when the screen's pixels change.
	forget(): void;
}

/* ---- Looking round ---- */

// What is under the pointer.
export type Hit = { pill: Node | null; step: Node | null; hint: string; remark: Remark | null; bubble: Bubble | null };

export interface Pointer {
	hitTest(e: MouseEvent): Hit;
	// A remark said in a little tip over its mark: on hover, or pinned by a tap.
	showRemark(r: Remark | null, pin?: boolean): void;
	shownRemark: Remark | null;
	remarkPinned: boolean;
	hovered: { pill: Node | null; step: Node | null; bubble: Bubble | null };
	// Bubbles off the ground, each how far up, 0 to 1.
	raised: Map<Bubble, number>;
}

export interface Camera {
	zoomBehavior: ZoomBehavior<HTMLCanvasElement, unknown>;
	glideTo(zoom: ZoomTransform, glide?: boolean): Transition<HTMLCanvasElement, unknown, null, undefined>;
	// The zoom framing these nodes, with a margin, zoomed in at least to `least`.
	framing(nodes: Node[], least: number): ZoomTransform;
}

export interface Search {
	field: HTMLInputElement;
	// Its label on one line.
	displayName(n: Node): string;
	// Glides to it and selects it.
	goTo(n: Node): void;
	// The zoom that shows it big enough to read.
	zoomToRead(n: Node): ZoomTransform;
}

/* A speech bubble over a pill or a step (see bubbles.ts): what it opens,
   what it is on, the radius of a corner's mark it is drawn in, and its
   box, without its tail. */
import type { BubbleKind } from '../toolbar';
export type { BubbleKind };
export type Bubble = { kind: BubbleKind; node: Node; r: number; box: Box };

// What a bubble says, in a popover grown out of it: open, of the bubble it is from.
export interface Overlay {
	shown: Bubble | null;
	open(b: Bubble): void;
	close(): void;
}

// A product or a step picked out, its arrows lit; let go of with null.
export interface Selector {
	select(n: Node | null): void;
	selectStep(n: Node): void;
	close(): void;
	// Frames a product and everything made from it; or the whole, for null.
	focusOn(id: string | null, glide: boolean): void;
}
