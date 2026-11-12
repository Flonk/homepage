import AcidWhey from './AcidWhey.astro';
import AmericanCheese from './AmericanCheese.astro';
import BeerLabelGlue from './BeerLabelGlue.astro';
import ButterCow from './ButterCow.astro';
import CaseinPaint from './CaseinPaint.astro';
import CasuMarzu from './CasuMarzu.astro';
import DulceDeLeche from './DulceDeLeche.astro';
import Epoisses from './Epoisses.astro';
import Feta from './Feta.astro';
import GranaPadano from './GranaPadano.astro';
import Kaymak from './Kaymak.astro';
import LangtangYakCheese from './LangtangYakCheese.astro';
import Rasskase from './Rasskase.astro';
import Stilton from './Stilton.astro';
import WineFiningCasein from './WineFiningCasein.astro';

/* The stories told behind the T3 bubble on a pill, each a component, by
   the id of the node it is told of (its file's name in data/nodes/). Each
   is rendered into the page once, in a template, and copied into the
   popover when its bubble is pressed (see draw/overlay.ts): its markup and
   styles, with no script of its own. A node here has a bubble. */
export const STORIES: Record<string, (props: Record<string, never>) => unknown> = {
	acidWhey: AcidWhey,
	americanCheese: AmericanCheese,
	beerLabelGlue: BeerLabelGlue,
	caseinPaint: CaseinPaint,
	casuMarzu: CasuMarzu,
	iowaStateFairButterCow: ButterCow,
	dulce: DulceDeLeche,
	epoisses: Epoisses,
	feta: Feta,
	granaPadano: GranaPadano,
	kaymak: Kaymak,
	langtangYakCheese: LangtangYakCheese,
	appenzellerRasskase: Rasskase,
	stilton: Stilton,
	wineFiningCasein: WineFiningCasein,
};
