import { DRAWN } from './shape';
import type { Layer, Pour } from './state';

export function liquidDrawing(
	state: Pour,
	layersCtx: CanvasRenderingContext2D,
	pouringCaption: HTMLElement,
	traceGlass: (ctx: CanvasRenderingContext2D, fresh?: boolean) => void,
) {
	const { parts, liquids, sx, sy } = state;

	const drawLayers = () => {
		const { w, h, dpr, scale, layers, colour } = state;
		const c = layersCtx;
		c.setTransform(dpr, 0, 0, dpr, 0, 0);
		c.clearRect(0, 0, w, h);
		if (!layers.length) return;
		c.save();
		traceGlass(c);
		c.clip();
		const at = (l: Layer) => {
			const rise = 1 - (1 - Math.min(1, 2 * l.shown)) ** 2;
			return l.level - (1 - rise) * 3 * DRAWN * liquids[l.part].radius;
		};
		const below = (y: number) => {
			c.beginPath();
			c.rect(0, sy(y), w, h);
		};
		const ordered = [...layers].reverse();
		ordered.forEach((l, k) => {
			const under = ordered[k + 1];
			c.fillStyle = colour[l.part];
			c.beginPath();
			c.rect(0, sy(at(l)), w, under ? sy(at(under)) - sy(at(l)) : h);
			c.fill();
		});
		below(at(ordered[0]));
		c.clip();
		c.strokeStyle = 'rgb(0 0 0 / 0.025)';
		for (let i = 1; i <= 8; i++) {
			c.lineWidth = i * 0.03 * scale;
			traceGlass(c);
			c.stroke();
		}
		c.restore();
	};
	let named = -1;
	const draw = () => {
		if (state.turned) drawLayers();
		state.turned = false;
		const { w, h, dpr, scale, pouring, layers, colour, rgba } = state;
		const now = pouring && pouring.poured < liquids[pouring.part].quota ? pouring.part : -1;
		if (now !== named) {
			named = now;
			if (now >= 0) pouringCaption.textContent = parts[now].label;
			pouringCaption.classList.toggle('is-on', now >= 0);
		}
		liquids.forEach((l, i) => {
			const { ctx } = l;
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.clearRect(0, 0, w, h);
			let drops: { x: number; y: number }[] = [];
			let shown = 0;
			if (pouring?.part === i) {
				const pos = pouring.system.GetPositionBuffer();
				drops = Array.from({ length: pouring.system.GetParticleCount() }, (_, k) => pos[k]);
			} else {
				const layer = layers.find((y) => y.part === i && y.shown < 1);
				if (!layer) return;
				({ drops, shown } = layer);
			}
			const [red, green, blue, a] = rgba(colour[i]);
			l.canvas.style.opacity = String(a * Math.min(1, 2 - 2 * shown));
			const r = l.radius * scale * DRAWN;
			ctx.fillStyle = `rgb(${red * 255} ${green * 255} ${blue * 255})`;
			ctx.beginPath();
			for (const { x, y } of drops) {
				ctx.moveTo(sx(x) + r, sy(y));
				ctx.arc(sx(x), sy(y), r, 0, Math.PI * 2);
			}
			ctx.fill();
		});
	};

	return { drawLayers, draw };
}
