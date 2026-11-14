import type { Node, Arrow } from '../client/base';
import type { Drawing, Highlight } from './types';

export const makeHighlight = (G: Drawing): Highlight => {
	const changed = () => G.frames.requestPaint();
	const highlight: Highlight = {
		selected: null,
		selectedStep: null,
		inkedStep: null,
		litArrows: new Set(),
		lightArrowsOf: (n) => {
			const lit = new Set<Arrow>();
			const follow = (from: Node, outward: boolean) => {
				for (const a of G.layout.arrows) {
					const next = outward ? (a.source === from ? a.target : null) : a.target === from ? a.source : null;
					if (!next) continue;
					lit.add(a);
					if (next.hub) follow(next, outward);
				}
			};
			const through = (a: Arrow) => {
				for (let p = G.layout.parent.get(a.target); p && p !== a.source; p = G.layout.parent.get(p)) if (p === n) return true;
				return false;
			};
			if (n?.hub) for (const a of G.layout.arrows) if (through(a)) lit.add(a);
			if (n) {
				follow(n, true);
				follow(n, false);
			}
			highlight.litArrows = lit;
			changed();
		},
		inkStep: (n) => {
			highlight.inkedStep = n;
			changed();
		},
		drawingPlain: false,
		drawPlain: (draw) => {
			highlight.drawingPlain = true;
			try {
				draw();
			} finally {
				highlight.drawingPlain = false;
			}
		},
	};
	return highlight;
};
