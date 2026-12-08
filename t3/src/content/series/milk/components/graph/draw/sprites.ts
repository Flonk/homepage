import type { Box } from '../layout';
import type { InventoryCell } from '../layout/types';
import { spacing, type Node } from '../client/base';
import { font, roundRect, shownAt, type Pen } from '../render/canvas';
import type { Drawing, Painter, Sprite, SpriteCache } from './types';
import { toolbarOf } from '../toolbar';
import { BUBBLE } from '../settings';

export const makeSpriteCache = (G: Drawing): SpriteCache => {
	const { layout, highlight, pillPainter, heroPainter, markPainter, panelPainter } = G;
	const { colours } = G.appearance;
	const zoomLevelOf = (s: number) => 2 ** Math.round(Math.log2(s));
	const offscreenCanvas = (w: number, h: number, k: number, x0: number, y0: number) => {
		const canvas = new OffscreenCanvas(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)));
		const g = canvas.getContext('2d')!;
		g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
		g.letterSpacing = `${spacing}px`;
		return { canvas, g };
	};

	const PILL_SPRITES: [string, (n: Node) => unknown, (n: Node) => Box, Painter][] = [
		['p', (n) => n !== layout.root, layout.pillShadowBox, pillPainter.drawPill],
		['tails', (n) => n.protected, (n) => markPainter.markRowBox([markPainter.sealSpot(n)], 2.4), markPainter.drawSealTails],
		['f', (n) => n.regions?.length, (n) => around(markPainter.flagSpots(n)), markPainter.drawFlags],
		['seal', (n) => n.protected, (n) => markPainter.markRowBox([markPainter.sealSpot(n)], 1.6), markPainter.drawSeal],
		['b', (n) => n.beasts?.length, (n) => around(markPainter.animalSpots(n)), markPainter.drawAnimals],
		['tb', (n) => n !== layout.root && toolbarOf(n).sections.length, (n) => headersBox(n), markPainter.drawToolbar],
	];
	const headersBox = (n: Node): Box => {
		const { r, y0, y1, sections } = toolbarOf(n);
		return { x0: Math.min(...sections.map((x) => x.x0)) - 2 * r, x1: Math.max(...sections.map((x) => x.x1)) + 2 * r, y0: y0 - r * (BUBBLE.header + 0.3), y1: y1 + r * (BUBBLE.tail + BUBBLE.clear + BUBBLE.names) };
	};
	const around = (boxes: Box[]): Box => {
		const h = boxes[0].y1 - boxes[0].y0;
		return { x0: Math.min(...boxes.map((b) => b.x0)) - h, x1: Math.max(...boxes.map((b) => b.x1)) + h, y0: Math.min(...boxes.map((b) => b.y0)) - h * 0.5, y1: Math.max(...boxes.map((b) => b.y1)) + h * 0.5 };
	};
	const drawCell = (g: Pen, { box, said, tray }: InventoryCell, s: number) => {
		const px = layout.inventory!.captionFont;
		roundRect(g, box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0, px * (tray ? 0.3 : 0.5));
		if (tray) {
			g.fillStyle = colours.panel;
			g.fill();
		}
		g.lineWidth = 1 / s;
		g.strokeStyle = colours.line;
		g.stroke();
		if (tray || !shownAt(px, s)) return true;
		g.font = font(px, '600');
		g.textAlign = 'left';
		g.textBaseline = 'top';
		g.fillStyle = colours.dim;
		g.fillText(said, box.x0 + px, box.y0 + px * 0.6);
		return true;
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
		...(layout.inventory?.cells ?? []).map((c, i) => ({ key: `inventory:${i}`, box: c.box, draw: (g: Pen, at: number) => drawCell(g, c, at) })),
		...[...layout.panels.keys()].map((p) => ({ key: `panel:${p.id}`, box: layout.panelBox(p), draw: (g: Pen, at: number) => panelPainter.drawPanel(g, p, at) })),
		...layout.nodesWithStepLabel.map((n) => {
			const box = layout.stepLabelBox(n);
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
		...layout.heroes.map((h) => ({
			key: `hero:${h.family.id}`,
			box: { x0: h.x - h.r, x1: h.x + h.r, y0: h.y - h.r, y1: h.y + h.r },
			draw: (g: Pen, at: number) => heroPainter.drawHero(g, h, at),
		})),
		...pillSpritesOf(layout.nodesWithPills),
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
