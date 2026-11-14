import type { Beast } from '../schema';

export const MARK: Record<Beast, string> = {
	cow: '🐄',
	sheep: '🐑',
	goat: '🐐',
	horse: '🐎',
	donkey: '🫏',
	buffalo: '🐃',
	camel: '🐪',
	yak: '🦬',
	reindeer: '🦌',
	human: '🤱',
};
export const MILK: Record<Beast, string> = {
	cow: 'cow',
	sheep: 'sheep',
	goat: 'goat',
	horse: 'mare',
	donkey: 'donkey',
	buffalo: 'buffalo',
	camel: 'camel',
	yak: 'yak',
	reindeer: 'reindeer',
	human: 'human',
};
export const said = (beasts: Beast[]) => `From ${beasts.map((b) => MILK[b]).join(' and ')} milk`;
export const titled = (b: Beast) => `${MILK[b][0].toUpperCase()}${MILK[b].slice(1)} milk`;
