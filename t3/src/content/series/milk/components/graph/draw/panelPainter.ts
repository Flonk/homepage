import { type Node, PANEL_PADDING } from '../client/base';
import { CAPTION_FONT } from './pillPainter';
import { type Pen, shownAt } from '../render/canvas';
import type { Drawing, PanelPainter } from './types';

export const makePanelPainter = (G: Drawing): PanelPainter => {
	const { layout, pillPainter } = G;
	const colours = G.appearance.colours;

	const ROW_NAME_INSET = 8;
	const drawPanel = (g: Pen, family: Node, s: number) => {
		const panel = layout.panels.get(family)!;
		const top = family.y + family.h / 2;
		const left = family.x - family.w / 2;
		const r = layout.pillCornerRadius(family);
		const band = layout.photoSize(family);
		g.beginPath();
		g.moveTo(left, top);
		g.lineTo(left, top + panel.h - r);
		g.arcTo(left, top + panel.h, left + r, top + panel.h, r);
		g.lineTo(left + band, top + panel.h);
		g.lineTo(left + band, top);
		g.closePath();
		g.fillStyle = colours.land;
		g.fill();
		g.beginPath();
		g.moveTo(left, top);
		g.lineTo(left, top + panel.h - r);
		g.arcTo(left, top + panel.h, left + r, top + panel.h, r);
		g.lineTo(left + panel.w - r, top + panel.h);
		g.arcTo(left + panel.w, top + panel.h, left + panel.w, top + panel.h - r, r);
		g.lineTo(left + panel.w, top);
		g.lineWidth = 1.2 * panel.scale;
		g.strokeStyle = colours.tableEdge;
		g.stroke();
		const k = panel.scale;
		for (const [days] of panel.times) pillPainter.drawLine(g, left + panel.xOf(days), top, left + panel.xOf(days), top + panel.h, 0.75 * k, colours.grid);
		for (const { y, h } of panel.rows.slice(0, -1)) pillPainter.drawLine(g, left + band, top + y + h + (PANEL_PADDING * k) / 2, left + panel.w, top + y + h + (PANEL_PADDING * k) / 2, 0.75 * k, colours.grid);
		if (shownAt(CAPTION_FONT * k, s)) {
			g.textBaseline = 'middle';
			g.textAlign = 'right';
			for (const { firm, y, h } of panel.rows) pillPainter.drawCaption(g, firm, left + band - ROW_NAME_INSET * k, top + y + h / 2, k);
		}
		g.lineCap = 'round';
		for (const [c] of panel.at)
			if (!c.axes!.timeless && !panel.columns) pillPainter.drawLine(g, left + panel.xOf(c.axes!.days[0]), c.y, left + panel.xOf(c.axes!.days[1]), c.y, 3 * k, colours.line);
		g.lineCap = 'butt';
		return true;
	};

	return { drawPanel };
};
