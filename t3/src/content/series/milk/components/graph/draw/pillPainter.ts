import { type Pen, shownAt, font, roundRect, pillBody } from '../render/canvas';
import { SHOWN } from '../settings';
import { type Node, PICTURE_GAP, FONT, MONO, LINK_ROOM, LINE, LINK_MARK, PAD_X, ROOT_WORD, measure } from '../client/base';
import { drawStrip } from '../render/Processing';
import type { Drawing, PillPainter } from './types';

export const CAPTION_FONT = 11;
const TICK_FONT = 10;

export const makePillPainter = (G: Drawing): PillPainter => {
	const { layout, highlight } = G;
	const colours = G.appearance.colours;
	const isInked = (n: Node) => !highlight.drawingPlain && n === highlight.inkedStep;
	const isSelected = (n: Node) => !highlight.drawingPlain && n === highlight.selected;

	const drawStepLabel = (g: Pen, n: Node, s: number) => {
		if (!shownAt(layout.stepLabelFont(n), s)) return true;
		g.font = font(layout.stepLabelFont(n), 'italic 400');
		g.textAlign = 'center';
		g.textBaseline = 'alphabetic';
		g.fillStyle = isInked(n) ? (layout.hasCardChain(n) ? colours.lit : colours.accent) : colours.dim;
		for (const { said, y } of layout.stepLabelLines(n)) g.fillText(said, layout.stepLabelX(n), y);
		return true;
	};

	const drawCardChain = (g: Pen, n: Node, s: number) => {
		const chain = layout.cardChainOf(n);
		if (!shownAt(chain.font, s)) return true;
		if (chain.strip) drawStrip(g, chain.strip, chain.left, chain.top, chain.font, { ink: colours, s, px: s * G.viewport.pixelRatio, on: isInked(n) });
		return true;
	};

	const drawMilk = (g: Pen, milk: Node, s: number) => {
		const r = milk === layout.root ? layout.milkRadius : milk.w / 2;
		g.beginPath();
		g.arc(milk.x, milk.y, r, 0, Math.PI * 2);
		g.fillStyle = colours.milk;
		g.fill();
		g.save();
		g.clip();
		for (const texture of G.appearance.milkTextures) {
			const pattern = G.appearance.texturePattern(texture);
			if (!pattern) continue;
			pattern.setTransform(new DOMMatrix().scale(1 / s));
			g.globalCompositeOperation = texture === 'dots' ? 'overlay' : 'soft-light';
			g.fillStyle = pattern;
			g.fillRect(milk.x - r, milk.y - r, 2 * r, 2 * r);
		}
		g.restore();
		g.beginPath();
		g.arc(milk.x, milk.y, r, 0, Math.PI * 2);
		g.lineWidth = 2;
		g.strokeStyle = colours.rim;
		g.stroke();
		g.font = font(milk === layout.root ? layout.milkLabelFont : (ROOT_WORD * 2 * r * 100) / measure(milk.label, 100, '700'), '700');
		g.fillStyle = '#000';
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		g.fillText(milk === layout.root ? layout.milkLabel : milk.label, milk.x, milk.y);
	};

	const drawLine = (g: Pen, x0: number, y0: number, x1: number, y1: number, width: number, colour: string) => {
		g.beginPath();
		g.moveTo(x0, y0);
		g.lineTo(x1, y1);
		g.lineWidth = width;
		g.strokeStyle = colour;
		g.stroke();
	};
	const CAPTION_LINE = 13;
	const drawCaption = (g: Pen, text: string, x: number, y: number, k = 1) => {
		const spaced = g.letterSpacing;
		g.letterSpacing = '0.14em';
		g.font = font(CAPTION_FONT * k, '600');
		g.fillStyle = colours.text;
		g.fillText(text.toUpperCase(), x, y);
		g.letterSpacing = spaced;
	};
	const drawTick = (g: Pen, x: number, edge: number, major: boolean, k = 1) =>
		drawLine(g, x, edge - (major ? 8 : 4) * k, x, edge, (major ? 1.5 : 1) * k, major ? colours.text : colours.dim);
	const drawTickLabel = (g: Pen, text: string, x: number, edge: number, k = 1) => {
		g.font = font(TICK_FONT * k);
		g.fillStyle = colours.dim;
		g.fillText(text, x, edge - 12 * k);
	};

	const drawPill = (g: Pen, d: Node, s: number) => {
		if (d.round) {
			drawMilk(g, d, s);
			return true;
		}
		let whole = true;
		const x = d.x - d.w / 2;
		const y = d.y - d.h / 2;
		const r = layout.pillCornerRadius(d);
		const scale = layout.scaleOf(d);
		const px = s * G.viewport.pixelRatio;
		const corners = d.panel ? [r, r, 0, 0] : r;
		pillBody(g, x, y, d.w, d.h, corners, colours, px);
		let photoRoom = 0;
		if (d.image) {
			const side = layout.photoSize(d);
			photoRoom = side + PICTURE_GAP * scale;
			const im = shownAt(side, s, SHOWN.photo) ? G.appearance.imageOf(d.image.src) : null;
			if (im) {
				const crop = Math.min(im.naturalWidth, im.naturalHeight);
				g.save();
				roundRect(g, x, y, side, side, [r, 0, 0, r]);
				g.clip();
				g.drawImage(im, (im.naturalWidth - crop) / 2, (im.naturalHeight - crop) / 2, crop, crop, x, y, side, side);
				g.restore();
			} else if (shownAt(side, s, SHOWN.photo)) whole = false;
		}
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		const big = scale * layout.thickness(d);
		if (shownAt(FONT * big, s)) {
			g.font = `400 ${FONT * big}px ${MONO()}`;
			g.fillStyle = d.example && d.standing !== 'pick' && d.standing !== 'famous' ? colours.dim : colours.text;
			const lines = d.label.split('\n');
			const linkRoom = d.link ? LINK_ROOM * scale : 0;
			lines.forEach((l, i) => g.fillText(l, d.x + (photoRoom - linkRoom) / 2, d.y + (i - (lines.length - 1) / 2) * LINE * big));
			if (d.link) {
				const u = LINK_MARK * scale;
				g.save();
				g.translate(x + d.w - PAD_X * scale - u / 2, d.y);
				g.rotate(-Math.PI / 4);
				g.lineWidth = 0.15 * u;
				g.strokeStyle = colours.dim;
				for (const at of [-0.62 * u, -0.08 * u]) {
					roundRect(g, at, -0.22 * u, 0.7 * u, 0.44 * u, 0.22 * u);
					g.stroke();
				}
				g.restore();
			}
		}
		roundRect(g, x, y, d.w, d.h, corners);
		g.lineWidth = (isSelected(d) ? 2 : 1.2) * layout.pillRimWidth(d);
		g.strokeStyle = isSelected(d) ? colours.lit : d.panel ? colours.tableEdge : colours.rim;
		g.stroke();
		const edge = d.y + d.h / 2;
		g.lineCap = 'round';
		g.textBaseline = 'alphabetic';
		g.textAlign = 'center';
		const panel = layout.panels.get(d);
		if (d.panel && panel && shownAt(TICK_FONT * panel.scale, s)) {
			for (const [days, label] of panel.times) {
				const tx = d.x - d.w / 2 + panel.xOf(days);
				drawTick(g, tx, edge, true, panel.scale);
				drawTickLabel(g, label, tx, edge, panel.scale);
			}
			if (panel.named) {
				g.textAlign = 'left';
				drawCaption(g, panel.named, d.x - d.w / 2 + layout.photoSize(d) + 8 * panel.scale, edge - 6 * panel.scale, panel.scale);
				g.textAlign = 'center';
			}
		}
		if (d.scale && shownAt(TICK_FONT, s)) {
			const { to, every, unit, name: measures } = d.scale;
			const tickX = (v: number) => layout.rulerTickX(d, v);
			for (let v = 0; v <= to; v++) {
				const major = v % every === 0;
				drawTick(g, tickX(v), edge, major);
				if (major && v) drawTickLabel(g, `${v} ${unit}`, tickX(v), edge);
			}
			g.textAlign = 'right';
			drawTickLabel(g, ' 0', tickX(0) + 3, edge);
			const right = tickX(0) + 3 - g.measureText(' 0').width;
			measures.split('\n').reverse().forEach((line, i) => drawCaption(g, line, right, edge - 12 - i * CAPTION_LINE));
		}
		g.lineCap = 'butt';
		return whole;
	};

	return { drawPill, drawMilk, drawStepLabel, drawCardChain, drawLine, drawCaption };
};
