import type { Node, About, Protected, Cooked } from '../schema';
import { MILK } from './Beasts';
import { nameOf } from './Regions';
import { SAID as SET } from './Setting';

const milkOf = (n: Node, and: string) => (n.beasts ?? []).map((m) => MILK[m]).join(and);
export const about = (n: Node): About | undefined =>
	n.sources && {
		text: `A ${n.firm ? `${n.firm} ` : ''}cheese${n.beasts ? ` of ${milkOf(n, ' and ')} milk` : ''}${n.regions ? ` from ${n.regions.map(nameOf).join(', ')}` : ''}.`,
		sources: n.sources,
	};
export const facts = (n: Node) => [
	...(n.beasts ? [{ k: 'Milk', v: milkOf(n, ', ') }] : []),
	...(n.setting ? [{ k: 'Set by', v: SET[n.setting] }] : []),
	...(n.cooked ? [{ k: 'Curd', v: CURD[n.cooked] }] : []),
	...(n.rind ? [{ k: 'Rind', v: n.rind }] : []),
	...(n.protected ? [{ k: 'Protected', v: n.protected }] : []),
];
export const CURD: Record<Cooked, string> = {
	unheated: 'not heated',
	warmed: 'warmed, to about 40–48 °C',
	cooked: 'cooked, above about 48 °C',
};
export const SEAL: Record<Protected, string> = {
	PDO: 'Protected designation of origin (PDO)',
	PGI: 'Protected geographical indication (PGI)',
	TSG: 'Traditional speciality guaranteed (TSG)',
};
