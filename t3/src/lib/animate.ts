export type Motion = {
	at(t: number): number;
	apply(value: number): void;
	entry?(value: number): number;
};

type Context = {
	add(motion: Motion): () => void;
	hold(seconds: number): void;
	release(): void;
	note(motion: Motion, value: number): void;
	stop(): void;
	start(): void;
	readonly held: boolean;
};

const CONTEXTS = new WeakMap<Element, Context>();

export function contextFor(el: Element): Context {
	const owner = el.closest('[data-anim-context]') ?? el;
	let found = CONTEXTS.get(owner);
	if (!found) CONTEXTS.set(owner, (found = makeContext()));
	return found;
}

function makeContext(): Context {
	const motions = new Set<Motion>();
	const offset = new WeakMap<Motion, number>();
	const showing = new WeakMap<Motion, number>();
	const still = matchMedia('(prefers-reduced-motion: reduce)');

	let frame = 0;
	let last = 0;
	let clock = 0;
	let timer: ReturnType<typeof setTimeout> | null = null;
	let held = false;
	let stopped = false;

	const pause = () => {
		if (frame) cancelAnimationFrame(frame);
		frame = 0;
		last = 0;
	};

	const arm = () => {
		if (frame || stopped || held || still.matches || !motions.size) return;
		frame = requestAnimationFrame(step);
	};

	const step = (now: number) => {
		frame = 0;
		clock += last ? (now - last) / 1000 : 0;
		last = now;
		for (const m of motions) {
			const value = m.at(clock - (offset.get(m) ?? 0));
			showing.set(m, value);
			m.apply(value);
		}
		arm();
	};

	const run = () => {
		if (!frame) last = 0;
		arm();
	};

	const reseat = (m: Motion) => offset.set(m, clock - (m.entry?.(showing.get(m) ?? 0) ?? 0));

	const ctx: Context = {
		add(motion) {
			motions.add(motion);
			reseat(motion);
			run();
			return () => {
				motions.delete(motion);
				if (!motions.size) pause();
			};
		},
		note(motion, value) {
			showing.set(motion, value);
		},
		hold(seconds) {
			held = true;
			pause();
			if (timer !== null) clearTimeout(timer);
			timer = setTimeout(() => ctx.release(), Math.max(0, seconds) * 1000);
		},
		release() {
			if (timer !== null) clearTimeout(timer);
			timer = null;
			held = false;
			for (const m of motions) reseat(m);
			run();
		},
		stop() {
			stopped = true;
			pause();
		},
		start() {
			stopped = false;
			run();
		},
		get held() {
			return held;
		},
	};

	still.addEventListener('change', () => (still.matches ? pause() : run()));

	return ctx;
}
