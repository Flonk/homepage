import { b2BodyType, b2EdgeShape, b2World } from '@box2d/core';
import { b2ParticleFlag, b2ParticleSystemDef, type b2ParticleSystem } from '@box2d/particles';
import { HEIGHT, halfWidth, SIDE, FLOOR, FOOT, RADIUS, DRAWN, LANES, FINE_LANES, SPOUT_Y, SPOUT_SPEED, GENTLE_SPEED, SLANT } from './shape';
import type { Pour } from './state';

export function settling(state: Pour, before: HTMLElement | undefined, drawLayers: () => void) {
	const { root, parts, liquids } = state;

	const world = b2World.Create({ x: 0, y: -10 });
	const body = world.CreateBody({ type: b2BodyType.b2_staticBody });
	const wall = (a: [number, number], b: [number, number]) =>
		body.CreateFixture({ shape: new b2EdgeShape().SetTwoSided({ x: a[0], y: a[1] }, { x: b[0], y: b[1] }) });
	wall([-FLOOR, 0], [FLOOR, 0]);
	for (let k = 1; k < SIDE.length; k++)
		for (const side of [-1, 1]) wall([side * SIDE[k - 1][0], SIDE[k - 1][1]], [side * SIDE[k][0], SIDE[k][1]]);

	let sincePour = 0;
	const lanes = (i: number) => (i === 0 ? LANES : FINE_LANES);
	const speed = (i: number) => (i === 0 ? SPOUT_SPEED : GENTLE_SPEED);
	const SETTLE = 3;
	const CALM = 4;
	const STEADY = 0.3;
	const WATER_LONGER = 0.5;
	const TURN = 0.8;
	const begin = () => {
		const part = parts.findIndex((p, i) => state.wanted.has(p.id) && !state.layers.some((l) => l.part === i));
		if (part < 0) return;
		const def = new b2ParticleSystemDef();
		def.radius = liquids[part].radius;
		def.dampingStrength = 0.2;
		def.pressureStrength = 0.4;
		if (parts[part].id === 'fat') def.viscousStrength = 0.4;
		state.pouring = { part, system: world.CreateParticleSystem(def), poured: 0, since: 0, level: -Infinity, steady: 0 };
	};
	const pour = () => {
		const pouring = state.pouring;
		if (!pouring) return;
		const { part, system } = pouring;
		const { radius, quota } = liquids[part];
		for (let lane = 0; lane < Math.min(lanes(part), quota - pouring.poured); lane++, pouring.poured++)
			system.CreateParticle({
				flags: parts[part].id === 'fat' ? b2ParticleFlag.b2_viscousParticle : b2ParticleFlag.b2_waterParticle,
				position: { x: SLANT.x + (lane - (lanes(part) - 1) / 2) * radius * 2, y: SPOUT_Y },
				velocity: { x: part === 0 ? SLANT.water : SLANT.rest, y: -speed(part) },
			});
	};
	const levelOf = (system: b2ParticleSystem, radius: number) => {
		const STRIP = radius * 4;
		const pos = system.GetPositionBuffer();
		let highest = -Infinity;
		for (let k = 0; k < system.GetParticleCount(); k++) highest = Math.max(highest, pos[k].y);
		const reach = halfWidth(highest) - radius;
		const top = new Map<number, number>();
		for (let k = 0; k < system.GetParticleCount(); k++) {
			if (Math.abs(pos[k].x) > reach) continue;
			const s = Math.round(pos[k].x / STRIP);
			top.set(s, Math.max(top.get(s) ?? -Infinity, pos[k].y + radius * DRAWN));
		}
		const tops = [...top.values()].sort((a, b) => a - b);
		return tops.length ? tops[tops.length >> 1] : null;
	};
	const freeze = () => {
		if (!state.pouring) return;
		const { part, system } = state.pouring;
		const level = levelOf(system, liquids[part].radius);
		const pos = system.GetPositionBuffer();
		const drops = Array.from({ length: system.GetParticleCount() }, (_, k) => ({ x: pos[k].x, y: pos[k].y }));
		world.DestroyParticleSystem(system);
		state.pouring = null;
		if (level === null) return;
		const reach = halfWidth(level) + RADIUS;
		const floor = body.CreateFixture({ shape: new b2EdgeShape().SetTwoSided({ x: -reach, y: level }, { x: reach, y: level }) });
		state.layers.push({ part, level, floor, drops, shown: 0 });
		drawLayers();
	};
	const empty = () => {
		delete root.dataset.settled;
		if (state.pouring) world.DestroyParticleSystem(state.pouring.system);
		state.pouring = null;
		for (const l of state.layers) body.DestroyFixture(l.floor);
		state.layers = [];
		drawLayers();
	};

	const tick = (dt: number) => {
		if (before && before.dataset.settled !== 'true') return;
		for (const l of state.layers)
			if (l.shown < 1) {
				l.shown = Math.min(1, l.shown + dt / TURN);
				state.turned = true;
			}
		if (!state.pouring) begin();
		const pouring = state.pouring;
		if (!pouring) {
			if (state.layers.every((l) => l.shown >= 1)) root.dataset.settled = 'true';
			return;
		}
		const { part, system } = pouring;
		sincePour += dt;
		if (pouring.poured < liquids[part].quota && sincePour >= (2 * liquids[part].radius) / speed(part)) {
			sincePour = 0;
			pour();
		}
		world.Step(dt, { velocityIterations: 6, positionIterations: 2, particleIterations: 3 });
		const pos = system.GetPositionBuffer();
		for (let k = system.GetParticleCount() - 1; k >= 0; k--) {
			const { x, y } = pos[k];
			if (y < -FOOT - 0.3 || (y < HEIGHT && Math.abs(x) > halfWidth(y) + 2 * liquids[part].radius)) system.DestroyParticle(k);
		}
		if (pouring.poured < liquids[part].quota) return;
		pouring.since += dt;
		system.SetDamping(1);
		const calm = Math.exp(-CALM * dt);
		const vel = system.GetVelocityBuffer();
		for (let k = 0; k < system.GetParticleCount(); k++) {
			vel[k].x *= calm;
			vel[k].y *= calm;
		}
		const level = levelOf(system, liquids[part].radius) ?? -Infinity;
		if (Math.abs(level - pouring.level) < liquids[part].radius * 0.5) pouring.steady += dt;
		else {
			pouring.level = level;
			pouring.steady = 0;
		}
		const longer = part === 0 ? WATER_LONGER : 0;
		if (pouring.steady > STEADY + longer || pouring.since > SETTLE + longer) freeze();
	};

	return { tick, empty };
}
