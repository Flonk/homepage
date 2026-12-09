import type * as S from '../components/graph/schema';

export const GROUPS: S.Group[] = [
	{
		name: 'Milks',
		ids: ['certified', 'milchAbHof', 'homogenised', 'pasteurised', 'fresh', 'esl', 'uht', 'thermised', 'lactoperoxidaseMilk', 'sterilised', 'evaporated', 'milkPowder', 'maltedMilk', 'flavouredMilk', 'milkTea', 'saltedMilkTea', 'tehTarikKind', 'hongKongMilkTea', 'milkCoffee', 'lactoseFree', 'tonedMilk', 'bakedMilk', 'skimRaw', 'semi', 'semiUht', 'semiEvaporated', 'skimmed', 'ultrafilteredMilk', 'skimmedEvaporated', 'skimmedPowder', 'lowHeatSkimMilkPowder', 'mediumHeatSkimMilkPowder', 'highHeatSkimMilkPowder', 'filledMilk', 'calfReplacer', 'recombined', 'reconstituted', 'infantFormula'],
	},
	{
		name: 'Creams',
		ids: ['rawCream', 'cream', 'clotted', 'coffeeCream', 'kaffeeobers', 'cremeDeLeite', 'halfAndHalf', 'cremeLegere', 'kaffeerahm', 'singleCream', 'lightCream', 'namaKurimu', 'mediaCrema', 'pannaDaCucina', 'schlagsahne', 'schlagobers', 'cremeFluide', 'vollrahm', 'thickenedCream', 'whipping', 'heavyCream', 'cremeDouble', 'vispgradde', 'doppelrahm', 'double', 'evaporatedCream', 'whippedCream', 'culturedCream', 'saureSahne', 'graddfil', 'sauerrahm', 'saurerHalbrahm', 'smetana', 'sourCream', 'tejfol', 'schmand', 'cremeFraiche', 'romme', 'cremaMexicana', 'mascarpone', 'posset', 'pannaCotta', 'rommegrot'],
	},
	{
		name: 'Butter & fat',
		ids: ['butter', 'dairySpread', 'compoundButter', 'culturedButter', 'culturedButtermilk', 'mildButter', 'butterfat', 'gheeResidue', 'brownButter', 'clarified', 'amf', 'milkFatFractions', 'smen', 'bogButter', 'nitirKibbeh', 'butterTea', 'churn', 'buttermilk', 'staka', 'stakovoutiro'],
	},
	{
		name: 'Cooked & sweet',
		ids: ['condensed', 'dulce', 'khoa', 'khoaSweets', 'rabri', 'kulfi', 'nimish', 'kheer', 'milkPudding', 'muhallebi', 'semolinaPudding', 'breadPudding', 'vermicelliPudding', 'ricePudding', 'milkSoup', 'iceCream', 'milkshake', 'frozenYoghurt', 'gomme', 'junket', 'custard', 'custardTart', 'floatingIsland', 'flan', 'milkChocolate', 'milkCaramel', 'brigadeiro'],
	},
	{
		name: 'Fermented',
		ids: ['soured', 'sourMilkSoup', 'gourdMilk', 'dickmilch', 'filmjolk', 'dahi', 'ymer', 'ymerWhey', 'cultureButtermilk', 'piima', 'ropy', 'ryazhenka', 'kefir', 'mildYoghurt', 'probioticYoghurt', 'probioticDrink', 'yoghurt', 'yoghurtSoup', 'mishtiDoi', 'creamYoghurt', 'heatTreatedYoghurt', 'shanklish', 'zhentytsia', 'greek', 'greekWhey', 'ayran', 'drinkingYoghurt', 'fermButter', 'fermButtermilk', 'driedYoghurt', 'kishk', 'qaraqurut', 'dadiah', 'mursik', 'choormog', 'agaran', 'milletMilk', 'calpis'],
	},
	{ name: 'Alcohol', ids: ['kumis', 'arkhi', 'arkhiGrades', 'stillCheese', 'blaand', 'wheyVodka', 'creamLiqueur'] },
	{
		name: 'Acid & heat-set',
		ids: ['curd', 'quark', 'magerquark', 'speisequark20', 'sahnequark', 'rahmquark', 'doppelrahmquark', 'cottageCheese', 'creamCheese', 'skyr', 'skyrWhey', 'sourMilkCheese', 'cookedCheese', 'mish', 'byaslag', 'eezgii', 'rushan', 'chhena', 'chhenaWhey', 'paneer', 'chhenaSweets', 'sweetCurd', 'glazedCurdBar', 'cheesecake', 'plantCheese', 'buttermilkCheese', 'hardChhurpi'],
	},
	{
		name: 'Cheese',
		ids: ['rennetCurd', 'freshCheese', 'lacticCheese', 'stracchinoType', 'softGoat', 'mountainCheese', 'italianMountain', 'caciottaType', 'pressedGoat', 'iberianPressed', 'britishFarmhouse', 'northEastPressed', 'balkanPressed', 'latinPressed', 'smokedCheese', 'farmhousePressed', 'ovinePressed', 'pecorinoType', 'grana', 'bloomy', 'blue', 'washed', 'alpine', 'cheddared', 'washedCurd', 'insect', 'tulum', 'processed', 'cheesePowder', 'grilling', 'pastaFilata', 'stracciatella', 'lumpCheese', 'steamedCheese', 'bryndza', 'sunDriedCheese', 'brined'],
	},
	{
		name: 'Whey',
		ids: ['sweetWhey', 'acidWhey', 'animalFeed', 'fertiliser', 'biogas', 'wheyCream', 'wheyButter', 'wheyCheese', 'prim', 'ricotta', 'wheyPowder', 'wpc', 'wpi', 'permeate', 'delactosedPermeate', 'demineralisedWhey', 'heatWheyProtein', 'microparticulatedWhey', 'milkSerumDrink', 'nativeWhey'],
	},
	{
		name: 'Sugars & proteins',
		ids: ['lactose', 'lactoseDerivatives', 'lactitol', 'lactobionicAcid', 'tagatose', 'milkMinerals', 'alphaLactalbumin', 'betaLactoglobulin', 'acidCasein', 'acidCaseinWhey', 'rennetCasein', 'caseinWhey', 'caseinate', 'lactoferrin', 'mpc', 'mpc70', 'mpc80', 'milkProteinIsolateMpi', 'milkPermeate', 'mcc', 'mfgm'],
	},
	{ name: 'Materials', ids: ['caseinGlue', 'beerLabelGlue', 'caseinPaint', 'galalith', 'lanital', 'blotto', 'wineFiningCasein', 'butterSculpture', 'litmusMilk', 'skimMilkAgar', 'milkSpray', 'caseinCoating'] },
	{
		name: 'Medicine',
		ids: ['lactulose', 'inhalers', 'glycomacropeptide', 'caseinHydrolysate', 'wheyHydrolysate', 'cppAcp', 'milkDrugs', 'travelan', 'lactotripeptide', 'lactoperoxidase', 'tabletLactose', 'donorMilk', 'ghrita'],
	},
	{ name: 'Colostrum', ids: ['colostrum', 'colostrumPudding', 'colostrumPowder'] },
];

export const LIGHT = 0.4;
