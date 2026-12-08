import type { Graph } from '../client/base';
import type { GraphLayout, LayoutOptions } from './types';
import { lay, assemble } from './pipeline';
import { withInventory } from './inventory';
import { arrangePolar } from './polar';
import { arrangeQuarters } from './arrange';
import { arrangeFishbone } from './fishbone';
import { layCheeseDisc } from './cheeseDisc';
import { standInForDisc, swapInDisc } from './withDisc';

export type { Box, GraphLayout } from './types';

const INVENTORY = true;
const CHEESE_DISC = true;
const ARRANGE: (laid: ReturnType<typeof lay>) => Parameters<typeof assemble>[1] = [arrangePolar, arrangeQuarters, arrangeFishbone][2];

export function layout(data: Graph, opts: LayoutOptions = {}): GraphLayout {
	const disc = CHEESE_DISC ? layCheeseDisc(data, '', opts.inward, 0) : null;
	const stood = disc ? standInForDisc(data, disc) : null;
	const laid = lay(stood ? stood.data : data, stood ? { ...opts, stands: stood.stands } : opts);
	const arranged = ARRANGE(laid);
	const plain = assemble(laid, arranged);
	const main = disc ? swapInDisc(plain, arranged?.routeOf ?? laid.arrows.routeOf, disc, (facing) => layCheeseDisc(data, '', opts.inward, facing)) : plain;
	return INVENTORY ? withInventory(main, data, opts) : main;
}
