import type { b2Fixture } from '@box2d/core';
import type { b2ParticleSystem } from '@box2d/particles';

export type Part = { id: string; label: string; share: number };

export type Layer = { part: number; level: number; floor: b2Fixture; drops: { x: number; y: number }[]; shown: number };
export type Pouring = { part: number; system: b2ParticleSystem; poured: number; since: number; level: number; steady: number };
export type Liquid = {
	radius: number;
	canvas: HTMLCanvasElement;
	ctx: CanvasRenderingContext2D;
	blur: SVGFEGaussianBlurElement;
	quota: number;
};

export type Pour = {
	root: HTMLElement;
	parts: Part[];
	liquids: Liquid[];
	wanted: Set<string>;
	colour: string[];
	rgba: (css: string) => number[];
	layers: Layer[];
	pouring: Pouring | null;
	turned: boolean;
	w: number;
	h: number;
	dpr: number;
	scale: number;
	ox: number;
	oy: number;
	sx: (x: number) => number;
	sy: (y: number) => number;
};
