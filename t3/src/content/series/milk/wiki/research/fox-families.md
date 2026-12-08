# Cheese families against Fox & McSweeney

Reference scheme: Fox, McSweeney, Cogan & Guinee (eds), *Cheese: Chemistry, Physics and Microbiology*, Vol. 2 "Major Cheese Groups", 3rd ed., 2004. The chapter list, verified on the Elsevier contents page (<https://shop.elsevier.com/books/cheese-chemistry-physics-and-microbiology-volume-2/fox/978-0-12-263653-0>), defines 13 groups:

| | Group |
|---|---|
| F1 | Extra-hard |
| F2 | Cheddar and related dry-salted |
| F3 | Gouda and related |
| F4 | Propionic (Swiss-type) |
| F5 | Surface mould |
| F6 | Blue |
| F7 | Bacterial surface-ripened (smear) |
| F8 | Brine |
| F9 | Pasta filata |
| F10 | Ewe's and goat's milk |
| F11 | Acid and acid/rennet curd |
| F12 | Acid-heat |
| F13 | Processed |

The overview chapter's own tree (McSweeney, Ottogalli & Fox) was not readable online. The top split on coagulation is confirmed by the 2017 *Fundamentals* abstract.

## Method

- 10 Haiku agents, about 29 cheeses each, 285 cheeses in total, offline: the `about` text plus model knowledge.
- Each cheese got a Fox group, a confidence, whether our family fits, and a better family of ours if one clearly fits.
- Raw output is in `research/fox/out*.json`.
- Every flagged misfit was spot-checked by hand.
- Brief caveat: the brief put Gruyère and Comté under F7, while the agents used F4. For alpine, both count as a fit.

## Family alignment

| Our family | n | Fox | Verdict |
|---|---|---|---|
| bloomy | 12 | F5 12/12 | aligned |
| blue | 11 | F6 11/11 | aligned |
| pastaFilata, steamedCheese | 22 | F9 21/22 | aligned (steamed = smoked pasta filata) |
| brined | 10 | F8 9/10 | aligned |
| cheddared, britishFarmhouse | 18 | F2 17/18 | aligned |
| grana (now "Extra-hard cheese") | 5 | F1 5/5 | aligned |
| alpine, italianMountain | 27 | F4 22, F7 3 | aligned with Swiss-type |
| washed | 18 | F7 14, F10 3 | aligned; 3 sheep cheeses misfiled |
| lacticCheese | 10 | F11 8 | aligned |
| pecorinoType, ovinePressed, pressedGoat | 22 | F10 20 | aligned (Fox groups these by species) |
| washedCurd | 13 | F3 6, F2 4, F4 1 | split: Fox puts Colby and Jack with Cheddar, Maasdam with Swiss-type |
| processed | 14 | F13 13 | aligned |
| freshCheese, grilling, sunDriedCheese, caciottaType, tulum, latin/iberian/balkan/northEast/farmhouse/mountain/smoked pressed, stracchinoType, plantCheese | ~80 | mostly NONE | no Fox group: unripened rennet cheeses, grilling cheeses and regional pressed families sit outside the 13 groups |

Fox covers about 70% of our cheeses cleanly. The rest are rennet cheeses that Fox doesn't group: fresh, grilling and sun-dried cheeses, plus most regional pressed families. Our regional families are an addition, not a contradiction.

## Misfits

**Clear moves.** High or medium confidence, and they checked out by hand:
- Processed cheese (the generic node): cheddared → processed
- Ossau-Iraty: washed → ovinePressed. Uncooked pressed sheep cheese, no smear.
- Garrotxa: softGoat → pressedGoat
- Casciotta d'Urbino: stracchinoType → caciottaType
- Caciotta mista ovi-vaccina del Lazio: pecorinoType → caciottaType
- Caciottina Montanara: italianMountain → caciottaType
- Takammart, Renost: freshCheese → sunDriedCheese. Dried to keep, not eaten fresh.

**Decisions, because Fox and our family names disagree:**
- Colby, Monterey Jack, Colby-Jack, Queso Chihuahua (washedCurd). Fox files them with Cheddar (F2), but they are washed-curd and not cheddared. Either keep them, or rename `cheddared` to "Cheddar and related" and move them.
- Maasdam (washedCurd). Fox puts it in F4 with the eye cheeses. Our alpine family is defined by the 50–56 °C cook, which Maasdam doesn't get.
- Västerbottensost (alpine → grana?). It is granular and Parmesan-like, but cooked and made like a Swiss-type cheese.

**Worth a look**, medium or low confidence:
- Livno cheese → balkanPressed
- Bosnian smoked cheese → balkanPressed
- Krasotyri Kou → balkanPressed
- Orla → ovinePressed
- Cotija → latinPressed
- Butterkäse → washedCurd
- Frico (a dish of fried Montasio, not a cheese)
- Yeghegnadzor (not brine-ripened?)
- Muenster, Murazzano, Pied-de-Vent

**Rejected flags**, where the agents were wrong:
- The 7 processed cheeses: the agent didn't know our processed family.
- Wagashi and Aghoughlou: plant-set is a coagulation group and correct.
- The three hrudka cheeses: hrudka *is* the lump curd.
- Queso de mano: hand-kneaded and stretched.
- Cremoso: a briefly ripened soft rennet cheese.
- Saint-Marcellin: lactic-leaning soft cheese; kept in lactic.
