import type { Setting } from '../schema';

export const SAID: Record<Setting | 'none', string> = {
	rennet: 'rennet',
	'rennet-acid': 'acid and a little rennet',
	acid: 'acid',
	'acid-heat': 'acid and heat',
	plant: 'plant enzymes',
	heat: 'heat alone',
	none: 'nothing, only melted',
};
