import type { Box } from '../layout';
import { spacing, type Node } from '../client/base';
import type { Pen } from '../render/canvas';
import type { Drawing, Painter, Sprite, SpriteCache } from './types';
import { toolbarOf } from '../toolbar';
import { BUBBLE } from '../settings';

/* What the picture is drawn from, past its arrows: each thing with the
   box it takes, shadows and all, and how to draw it, in the order drawn;
   drawn into tiles of the picture (see tiles.ts), and the selected pill's
   over them. */
export const makeSpriteCache = (G: Drawing): SpriteCache => {
	const { layout, highlight, pillPainter, markPainter, panelPainter } = G;
	const zoomLevelOf = (s: number) => 2 ** Math.round(Math.log2(s));
	const offscreenCanvas = (w: number, h: number, k: number, x0: number, y0: number) => {
		const canvas = new OffscreenCanvas(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)));
		const g = canvas.getContext('2d')!;
		g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
		g.letterSpacing = `${spacing}px`;
		return { canvas, g };
	};

	/* A pill's sprites, each with whether it has one and its box. Drawn
	   kind by kind in this order, every pill's before the next kind: a
	   seal's ribbons under the flags of the pill below, its rosette over its
	   own. */
	const PILL_SPRITES: [string, (n: Node) => unknown, (n: Node) => Box, Painter][] = [
		['p', (n) => n !== layout.root, layout.pillShadowBox, pillPainter.drawPill],
		['tails', (n) => n.protected, (n) => markPainter.markRowBox([markPainter.sealSpot(n)], 2.4), markPainter.drawSealTails],
		// Its flags in its toolbar, with their words.
		['f', (n) => n.regions?.length, (n) => around(markPainter.flagSpots(n)), markPainter.drawFlags],
		['seal', (n) => n.protected, (n) => markPainter.markRowBox([markPainter.sealSpot(n)], 1.6), markPainter.drawSeal],
		['i', (n) => n.unsure, (n) => markPainter.markRowBox(markPainter.remarksOf(n), 1.6), markPainter.drawRemarks],
		// Its animals in its toolbar, and its toolbar's headers over all of it.
		['b', (n) => n.beasts?.length, (n) => around(markPainter.animalSpots(n)), markPainter.drawAnimals],
		['tb', (n) => n !== layout.root && toolbarOf(n).sections.length, (n) => headersBox(n), markPainter.drawToolbar],
	];
	// A pill's toolbar, with the room its headers take over it and its captions under it, and some to spare to the sides.
	const headersBox = (n: Node): Box => {
		const { r, y0, y1, sections } = toolbarOf(n);
		return { x0: Math.min(...sections.map((x) => x.x0)) - 2 * r, x1: Math.max(...sections.map((x) => x.x1)) + 2 * r, y0: y0 - r * (BUBBLE.header + 0.3), y1: y1 + r * (BUBBLE.tail + BUBBLE.clear + BUBBLE.names) };
	};
	// The box round these, with room for the words over and under them, half their height, and out to the side, as long as they are high.
	const around = (boxes: Box[]): Box => {
		const h = boxes[0].y1 - boxes[0].y0;
		return { x0: Math.min(...boxes.map((b) => b.x0)) - h, x1: Math.max(...boxes.map((b) => b.x1)) + h, y0: Math.min(...boxes.map((b) => b.y0)) - h * 0.5, y1: Math.max(...boxes.map((b) => b.y1)) + h * 0.5 };
	};
	const pillSpritesOf = (nodes: Node[]): Sprite[] =>
		PILL_SPRITES.flatMap(([kind, has, box, draw]) =>
			nodes.filter(has).map((n) => ({
				key: `${kind}:${n.id}${kind === 'p' ? `:${n === highlight.selected ? 1 : 0}` : ''}`,
				box: box(n),
				draw: (g: Pen, at: number) => draw(g, n, at),
			})),
		);
	const allSprites = (): Sprite[] => [
		...[...layout.panels.keys()].map((p) => ({ key: `panel:${p.id}`, box: layout.panelBox(p), draw: (g: Pen, at: number) => panelPainter.drawPanel(g, p, at) })),
		...layout.nodesWithStepLabel.map((n) => {
			const box = layout.stepLabelBox(n);
			// Room for italics and ink past the measured box.
			const wide = (box.x1 - box.x0) * 0.1 + layout.stepLabelFont(n) * 0.3;
			return {
				key: `s:${n.id}:${n === highlight.inkedStep ? 1 : 0}`,
				box: { ...box, x0: box.x0 - wide, x1: box.x1 + wide },
				draw: (g: Pen, at: number) => pillPainter.drawStepLabel(g, n, at),
			};
		}),
		...layout.nodesWithCardChain.map((n) => ({
			key: `t:${n.id}:${n === highlight.inkedStep ? 1 : 0}`,
			box: layout.cardChainOf(n).area,
			draw: (g: Pen, at: number) => pillPainter.drawCardChain(g, n, at),
		})),
		...pillSpritesOf(layout.nodesWithPills),
		// Each bubble on the ground, over the pills; off it, drawn again over that (see rise in pointer.ts). Room round it for its shadow, and its tail under it.
		...G.bubbles.map((b) => {
			const m = (b.box.y1 - b.box.y0) * 0.5;
			return {
				key: `bub:${b.kind}:${b.node.id}`,
				box: { x0: b.box.x0 - m, x1: b.box.x1 + m, y0: b.box.y0 - m, y1: b.box.y1 + m * 1.5 },
				draw: (g: Pen, at: number) => markPainter.drawBubble(g, b, at),
			};
		}),
	];

	return { zoomLevelOf, offscreenCanvas, allSprites, pillSpritesOf };
};
