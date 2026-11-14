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
