import type { ProcessingStep as Step, HeatTreatment, Ferment, Drying, Chip } from '../schema';
import type * as S from '../schema';
import type { z } from 'astro/zod';
import { MONO, SANS, measure } from '../client/base';
import { said as span, inUnit, inTime } from './Range';
import { font, shownAt, pillBody, wrap, type Paint, type Pen } from './canvas';

const TITLE: Record<HeatTreatment['does'] | Ferment['does'] | 'dry', [string, string]> = {
	heat: ['🔥 HEAT', 'heated'],
	melt: ['🫕 MELT', 'melted'],
	cook: ['🔥 COOK', 'cooked'],
	cool: ['❄️ COOL', 'cooled'],
	incubate: ['🦠 FERMENT', 'soured'],
	ripen: ['🦠 RIPEN', 'ripened'],
	smear: ['🦠 SMEAR', 'smeared'],
	pierce: ['🦠 PIERCE', 'pierced'],
	dry: ['☀️ DRY', 'dried'],
};
type Own = Exclude<Step['type'], 'custom' | 'heat' | 'ferment' | 'dry'>;
const OWN: Record<Own, [string, string]> = {
	pasteurise: ['🔥 PASTEURISE', 'pasteurised'],
	homogenise: ['🫧 HOMOGENISE', 'homogenised'],
	coagulate: ['🧀 COAGULATE', 'set'],
	churn: ['🧈 CHURN BUTTER', 'churned'],
	stretch: ['🧵 STRETCH', 'stretched'],
	smoke: ['💨 SMOKE', 'smoked'],
	brine: ['🧂 BRINE', 'brined'],
	drain: ['💧 DRAIN', 'drained'],
	cut: ['🔪 CUT', 'cut'],
	press: ['🗜️ PRESS', 'pressed'],
	mould: ['🫙 MOULD', 'moulded'],
	separate: ['🫗 SEPARATE', 'separated'],
	evaporate: ['🔥 BOIL DOWN', 'boiled down'],
	filter: ['🧪 FILTER', 'filtered'],
	microfilter: ['🧪 MICROFILTER', 'microfiltered'],
	ultrafilter: ['🧪 ULTRAFILTER', 'ultrafiltered'],
	nanofilter: ['🧪 NANOFILTER', 'nanofiltered'],
	diafilter: ['🧪 DIAFILTER', 'diafiltered'],
	add: ['➕ ADD', 'added to'],
	acidify: ['🍋 ACIDIFY', 'acidified'],
	washCurd: ['🚿 WASH CURD', 'washed'],
	standardise: ['⚖️ STANDARDIZE', 'standardised'],
	wash: ['🚿 WASH', 'washed'],
};
const HOW: Partial<Record<string, string>> = { hang: 'hung', cloth: 'in cloth', mould: 'in moulds', sieve: 'through a sieve', gravity: 'by gravity', centrifuge: 'by centrifuge', open: 'in the open', vacuum: 'under vacuum' };
const CURDLED: Record<S.Setting, [string, (of: string) => string]> = {
	rennet: ['with rennet', (of) => `The ${of} is curdled with rennet, an enzyme that makes its protein clump into a soft gel.`],
	acid: ['with acid', (of) => `The ${of} is curdled with acid, which makes its protein clump.`],
	'acid-heat': ['with acid', (of) => `The ${of} is curdled with acid, which makes its protein clump.`],
	'rennet-acid': ['by souring', (of) => `The ${of} is soured slowly with a little rennet, so it curdles into a soft, acid gel.`],
	plant: ['with a plant', (of) => `The ${of} is curdled with enzymes from a plant, which work like rennet.`],
	heat: ['by heat', (of) => `The ${of} is curdled by heat alone.`],
};
const CURDLED_ANYHOW = (of: string) => `The ${of} is curdled, its protein clumping into a soft gel.`;
const CUT: Record<NonNullable<z.infer<typeof S.Cut>['how']>, [string, string]> = {
	cut: ['🔪 CUT', 'cut'],
	mill: ['🔪 MILL', 'milled'],
	grind: ['🔪 GRIND', 'ground'],
	crumble: ['🔪 CRUMBLE', 'crumbled'],
	shred: ['🔪 SHRED', 'shredded'],
};
const ownSaid = (h: Step): (string | undefined)[] => {
	const pc = (r?: S.Range) => r && span(r, inUnit('%'));
	switch (h.type) {
		case 'brine':
			return [h.strength && `${pc(h.strength)} salt`];
		case 'drain':
			return [h.by && HOW[h.by]];
		case 'cut':
			return [h.size && span(h.size, inUnit(' mm'))];
		case 'separate':
			return [h.by && h.by !== 'centrifuge' ? HOW[h.by] : undefined, h.fat && `${pc(h.fat)} fat left`];
		case 'evaporate':
			return [];
		case 'filter':
			return [h.by && 'through cloth'];
		case 'acidify':
			return [h.with, h.pH && `pH ${span(h.pH, inUnit(''))}`];
		case 'standardise':
			return [pc(h.fat)];
		case 'washCurd':
			return [h.share && `${span(h.share, inUnit('%'))} of the whey`];
		case 'wash':
			return [h.what, h.in];
		case 'add':
			return [h.what === 'salt' ? undefined : h.what, pc(h.share)];
		default:
			return [];
	}
};
const OFF: Record<NonNullable<S.Separate['off']>, [string, string]> = {
	cream: ['🫗 SKIM OFF CREAM', 'skimmed'],
	fat: ['🫗 SKIM OFF FAT', 'skimmed'],
	curd: ['🫗 SKIM OFF CURD', 'skimmed'],
	skin: ['🥄 LIFT OFF SKIN', 'lifted off'],
	whey: ['🫗 SPIN OFF WHEY', 'spun off'],
	solids: ['🫗 SPIN OFF SOLIDS', 'spun off'],
	spores: ['🫗 SPIN OFF SPORES', 'spun off'],
};
const titleOf = (h: Step): [string, string] => {
	if (h.type === 'custom') return [`⚙️ ${h.name.toUpperCase()}`, h.name];
	if (h.type === 'separate' && h.by === 'centrifuge') return [`🌀 SPIN OFF ${h.off ? SPUN_OFF[h.off].toUpperCase() : 'IN A CENTRIFUGE'}`, 'spun'];
	if (h.type === 'separate' && h.off) return OFF[h.off];
	if (h.type === 'coagulate') return [['🧀 CURDLE', h.with ? `with ${h.with}` : h.by && CURDLED[h.by][0]].filter(Boolean).join(' '), 'curdled'];
	if (h.type === 'stretch' && h.into) return [`🧵 STRETCH into ${h.into}`, 'stretched'];
	if (h.type === 'smoke' && h.over) return [`💨 SMOKE over ${h.over}`, 'smoked'];
	if (h.type === 'add' && h.what === 'salt') return ['🧂 ADD SALT', 'salted'];
	if (h.type === 'cut' && h.how) return CUT[h.how];
	if (h.type in OWN) return OWN[h.type as keyof typeof OWN];
	const plain = h as HeatTreatment | Ferment | Drying;
	return TITLE[plain.type === 'dry' ? 'dry' : plain.does];
};

const SPUN_OFF: Record<NonNullable<S.Separate['off']>, string> = { cream: 'cream', fat: 'fat', curd: 'curd', skin: 'skin', whey: 'whey', solids: 'solids', spores: 'spores' };
const RISES: Partial<Record<NonNullable<S.Separate['off']>, string>> = {
	cream: 'The cream rises by itself and is skimmed off.',
	fat: 'The fat rises in lumps and is lifted off.',
	curd: 'The curd floats up and is skimmed off.',
	skin: 'The skin that forms on top is lifted off.',
};
const SAID_ALIKE: Partial<Record<Step['type'], (h: Step, of: string) => string | undefined>> = {
	homogenise: (_, of) => `The ${of} is forced through a tiny micrometer nozzle, which breaks fat globules into smaller ones. These stay suspended in the liquid without rising to the top.`,
	churn: (_, of) => `The ${of} is churned until its fat clumps into butter.`,
	separate: (h, of) =>
		h.type !== 'separate'
			? undefined
			: h.by === 'centrifuge'
				? `The ${of} is spun fast, which throws ${h.off ? `its ${SPUN_OFF[h.off]}` : 'it apart'} out from the rest.`
				: h.off === 'fat' && h.by !== 'gravity'
					? undefined
					: h.off && RISES[h.off],
	microfilter: (_, of) => `The ${of} is pressed through a membrane with tiny pores, which holds back bacteria, fat and the largest proteins.`,
	ultrafilter: (_, of) => `The ${of} is pressed through a fine membrane, which holds back its protein and fat and lets water, sugar and salts through.`,
	nanofilter: (_, of) => `The ${of} is pressed through a very tight membrane, which lets only water and some salts through.`,
	diafilter: (_, of) => `Water is added to the ${of} and filtered out again, which washes out more of its sugar and salts.`,
	standardise: () => 'Cream or skimmed milk is added, so the mixture hits a target fat percentage.',
	evaporate: (h, of) => {
		if (h.type !== 'evaporate') return undefined;
		const water = h.solids && span({ ...h.solids, min: h.solids.max === undefined ? undefined : 100 - h.solids.max, max: h.solids.min === undefined ? undefined : 100 - h.solids.min }, inUnit(' %'));
		const how = h.under === 'vacuum' ? ' in a vacuum, so it boils at a lower heat,' : '';
		return `The ${of} is boiled down${how} ${water ? `until only ${water} of it is water` : 'until much of its water is gone'}.`;
	},
	washCurd: () => 'The curd is washed in water, which takes out some of its sugar and acid.',
	stretch: (h) => `The ${('of' in h && h.of) || 'curd'} is kneaded and stretched in hot water until it turns smooth and stringy.`,
	smoke: (h) => `The ${('of' in h && h.of) || 'cheese'} is smoked, which gives it its colour and flavour.`,
	coagulate: (h, of) => (h.type === 'coagulate' ? (h.by ? CURDLED[h.by][1] : CURDLED_ANYHOW)(of) : undefined),
};
export const chip = (h: Step): Chip => {
	const [title, done] = titleOf(h);
	const parts = [
		h.type === 'homogenise' && h.bar && span(h.bar, inUnit(' bar')),
		...ownSaid(h),
		'seconds' in h && h.seconds && span(h.seconds, inTime),
		'temperature' in h && h.temperature && span(h.temperature, inUnit('°C')),
		'humidity' in h && h.humidity && `${span(h.humidity, inUnit('%'))} humidity`,
	].filter((x): x is string => !!x);
	const microbes = h.type === 'ferment' && h.adds?.microbes.length ? h.adds.microbes.map((m) => m.name).join(', ') : undefined;
	const note = SAID_ALIKE[h.type]?.(h, ('of' in h && h.of) || 'milk') || h.note;
	return { title, said: parts.join(' · '), done, ...(microbes && { microbes }), ...(note && { note }) };
};

export const CARD = { title: 1.1, parts: 0.42, said: 1, tiny: 0.28, note: 0.38, emoji: 2.2, column: 2.4, pad: 0.8, gap: 1.4, least: 5, letters: 48 };
type Line = { said: string; y: number; size: number; face: string; mono: boolean; dim: boolean };
export type Card = { x: number; y: number; w: number; h: number; lines: Line[]; emoji: string; indent: number };

export const card = (c: Chip, f: number): Card => {
	const lines: Line[] = [];
	const [emoji, ...named] = c.title.split(' ');
	const indent = (CARD.column + CARD.pad) * f;
	let y = CARD.pad * f;
	let after = 0;
	const put = (said: string, size: number, face: string, mono: boolean, dim: boolean, leading = 1.25) => {
		y += size * f * leading;
		after = size * f * (leading - 1);
		lines.push({ said, y: y - size * f * (leading - 1) - size * f * 0.18, size: size * f, face, mono, dim });
	};
	const across = measure('0'.repeat(CARD.letters), CARD.parts * f, '700', MONO());
	const heads = wrap(named.join(' ').toUpperCase(), across, CARD.title * f, '700', MONO());
	const parts = c.said ? wrap(c.said, across, CARD.parts * f, '700', MONO()) : [];
	const wide = Math.max(CARD.least * f, ...heads.map((l) => measure(l, CARD.title * f, '700', MONO())), ...parts.map((l) => measure(l, CARD.parts * f, '700', MONO())));
	for (const l of heads) put(l, CARD.title, '700', true, true, 1.25);
	for (const l of parts) put(l, CARD.parts, '700', true, true, 1.35);
	if (c.microbes) {
		y += 0.15 * f;
		for (const l of wrap(c.microbes, wide, CARD.tiny * f, '400')) put(l, CARD.tiny, '400', false, true, 1.25);
	}
	if (c.note) {
		y += 0.2 * f;
		for (const l of wrap(c.note, wide, CARD.note * f, '400')) put(l, CARD.note, '400', false, false, 1.3);
	}
	const words = y - after - CARD.pad * f;
	const inner = Math.max(words, CARD.emoji * 1.05 * f);
	for (const l of lines) l.y += (inner - words) / 2;
	return { x: 0, y: 0, w: indent + wide + 2 * CARD.pad * f, h: inner + 2 * CARD.pad * f, lines, emoji, indent };
};

export const drawCard = (g: Pen, c: Card, x: number, y: number, f: number, { ink, s, px, on }: Paint) => {
	pillBody(g, x, y, c.w, c.h, f * 0.25, ink, px);
	if (shownAt(CARD.emoji * f, s)) {
		g.font = font(CARD.emoji * f, '400', SANS());
		g.textAlign = 'left';
		g.textBaseline = 'alphabetic';
		g.fillStyle = ink.text;
		const m = g.measureText(c.emoji);
		const cx = x + (CARD.pad + CARD.column / 2) * f;
		const cy = y + c.h / 2;
		g.fillText(c.emoji, cx - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
	}
	g.textAlign = 'left';
	g.textBaseline = 'alphabetic';
	for (const l of c.lines) {
		if (!shownAt(l.size, s)) continue;
		g.font = font(l.size, l.face, l.mono ? MONO() : SANS());
		g.fillStyle = on ? ink.lit : l.dim ? ink.dim : ink.text;
		g.fillText(l.said, x + CARD.pad * f + c.indent, y + l.y);
	}
};
