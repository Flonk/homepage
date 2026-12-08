# Cheese make families: the data model after the re-split (2026-12-03)

This carries out the data half of the [cheese subdiagram decision](../decisions/cheese-subdiagram.md). The layout is not covered here.

## Tree

There are two levels: coagulation, then make family. Each family hangs straight off its coagulation node through its own `<coagulation>--<family>` process, which carries that family's make steps. A middle level of six make groups (curdFresh … curdCooked) was tried and then removed, because groups like "Eaten fresh" and "Soft cheese" did not belong together under one parent.

```
rennetCurd "Rennet curd"
  fresh:     freshCheese 220, grilling 7, lumpCheese 3
  stretched: pastaFilata 119, steamedCheese 10
  brined:    brined 97, tulum 14
  soft:      bloomy 154, washed 159, blue 139, stracchinoType 87*, softGoat 42*, insect 2
  pressed:   pecorinoType 105*, italianMountain 89*, ovinePressed 87*, caciottaType 67*, mountainCheese 65*,
             pressedGoat 52*, latinPressed 31*, northEastPressed 28*, iberianPressed 25*, balkanPressed 25*,
             farmhousePressed 24*, britishFarmhouse 20*, smokedCheese 16*, washedCurd 112, cheddared 60
  cooked:    alpine 88, grana 13*
  odd:       sunDriedCheese 8
lacticCheese "Lactic-set curd" 98 · plantCheese "Plant-set curd" 30 · processed 35 (re-made)
```

The words on the left are for reading only; there are no group nodes. Counts are cheese records whose `family` is set to that family (`*` marks a new family). The coagulation nodes are the ones that already existed. lacticCheese and plantCheese were relabelled from "…-set cheese" to "…-set curd".

Step labels: `build.ts` only allows `step` on split arrows, so the label for each edge comes from its `processing.steps`.

## New nodes (group "Cheese" in families.ts)

- Make groups: none. The six group nodes and their `rennetCurd--<group>` arrows were deleted, along with the reconciled records of the three arrows whose text had come from the old hardness bins (`rennetCurd--curdSurface/curdPressed/curdCooked`). That means the Codex and Tetra Pak texts on soft, semi-hard and hard cheese are no longer in the data. They are still in git history.
- Families, with their display labels. The ids stay as they are.

| id | label | what makes it different |
|---|---|---|
| stracchinoType | Young soft cheese | cow's milk, unpressed, ripened days to weeks, no mould or smear (stracchino, crescenza, queso cremoso) |
| softGoat | Soft goat's cheese | goat's milk set with rennet and left soft; goat's milk set slowly by acid stays in lacticCheese |
| pecorinoType | Pecorino (Italian sheep's cheese) | Italy's pressed sheep's cheeses |
| ovinePressed | Sheep's-milk pressed cheese | pressed sheep's cheese from outside Italy (Manchego, Idiazábal, kefalograviera) |
| italianMountain | Italian mountain cheese | cow's-milk wheels from Alpine and Apennine summer dairies, curd often warmed (Asiago, Montasio, Fontina, Piave) |
| mountainCheese | Mountain cheese | cow's-milk wheels from French, Swiss, Pyrenean and Slovene mountain dairies (Cantal, Salers, Tomme de Savoie, Tolminc) |
| caciottaType | Caciotta & Italian farm cheese | small rounds from lowland and hill farms in Italy, curd not heated, eaten young |
| pressedGoat | Pressed goat's cheese | goat's curd pressed firm instead of drained soft (Majorero, Ibores) |
| iberianPressed | Spanish & Portuguese cheese | cow's or mixed milk, rind often oiled or rubbed with paprika (Mahón, Tetilla, São Jorge) |
| britishFarmhouse | British & Irish farmhouse cheese | pressed on the farm, neither cheddared nor Gouda-type |
| northEastPressed | Northern & Eastern European cheese | pressed cheese of Scandinavia, Germany and Central and Eastern Europe that is not Gouda-type |
| balkanPressed | Balkan, Greek & Turkish cheese | ripened dry on a shelf, neither stretched nor kept in brine |
| latinPressed | Latin American farm cheese | farm cheese from settler traditions (queijo Canastra, queso Paipa) |
| smokedCheese | Smoked cheese | the finishing step is wood smoke (San Simón da Costa) |
| farmhousePressed | Farmhouse cheese from elsewhere | the remainder: lowland France, Réunion, North America, Egypt, Japan |
| grana | Parmesan-type grating cheese | long-aged, extra-hard cow's-milk cheese with a cooked curd |

  Ids that were already taken by a cheese (`stracchino`, `caciotta`, `pecorino`) got a `Type` suffix. The first pass made a `tomme` family (445 cheeses), which was then split into the regional and style families above and deleted.
- Existing family labels were left alone. `washedCurd` still reads "Washed-curd cheese" even though it is the Gouda-type family; it is worth relabelling.
- Removed: `semiHard`, `soft`, `hard`, `extraHard`. Gouda-type cheeses went into the existing `washedCurd`, which was not renamed.
- Edges: `rennetCurd--extraHard` became `rennetCurd--grana`. Every other family arrow is back to `rennetCurd--<family>`, with its content unchanged. New arrows, still unsourced: `rennetCurd--<each new pressed family>`, `rennetCurd--stracchinoType` and `rennetCurd--softGoat`. Two group steps were folded into family arrows. On `rennetCurd--pastaFilata`, the step "The curd is kneaded and stretched in the hot water" changed type from heat/cook to stretch. `rennetCurd--freshCheese` got a drain step ("drained in moulds or cloth and eaten within days"). The other families already carried their deciding step: press, the scald for alpine and grana, the smear, the drain.
- Side arrows: `hard--insect` was merged into `washedCurd--insect`, which was empty before. The other Mimolette description, from `semiHard--insect`, is kept as `washedCurd--insect~mimolette`. `semiHard--cheesePowder` became `cheddared--cheesePowder`, `hard--cheesePowder` became `grana--cheesePowder`, and `hard--processed` became `alpine--processed`. The rankings for insect, cheesePowder, processed, freshCheese and grilling were updated.
- Moved over from the old nodes: pictures (hard to grana; the semiHard and soft pictures went away with the groups) and production figures (semiHard dropped together with tomme because it mixed in Gouda-type cheese, soft to stracchinoType, hard to ovinePressed, extraHard to grana).
- The new family `about` texts are written from general knowledge and marked `unsourced`. Table picks were kept where they still apply (the old whys carry over), and a few new picks were added.

## Fields

- `cooked: unheated | warmed | cooked` (new in `schemas/terms.ts` and `node.ts`). It says how hot the curd gets in the vat: unheated is up to about 40 °C, warmed is about 40–48 °C, cooked is above about 48 °C. It is set on 914 cheeses, every one in the pressed and hard families: 607 unheated, 202 warmed, 105 cooked. `build.ts` passes it into the built graph (`PageNode.cooked`, in `schemas/page.ts`). It also shows in the cheese facts as "Curd: not heated / warmed, to about 40–48 °C / cooked, above about 48 °C" (the `CURD` map in `render/Cheese.ts`).
- `cooked` still matches the two families of the old "cooked" group: every alpine and grana cheese is cooked. Across all the families pressed at lower heat, only queijoBrazMatoGrossense (latinPressed) is marked cooked, going by its description.
- `setting` was filled in from the family on 991 cheeses: rennet for every rennet family, rennet-acid for lactic, plant, none for processed, and acid, acid-heat or heat for the acid and whey families outside the disc. Families with no clear majority (sunDried, cottage, cream cheese) were left alone. These values are not flagged as inferred.
- `also`: 47 were dropped. That covers the self-references, the links to the abolished hardness bins, washed or bloomy rinds on alpine, lactic and pressed cheeses (now a rind badge; `rind` was set on 3), Colby+cheddared, and Sbrinz/Samsø+alpine. The 5 cheeses that were bloomy+blue became blue+bloomy (Cambozola and others). These hybrids were kept: blue+bloomy, blue+cheddared, cheddared+alpine, pastaFilata+brined/grilling, tulum+brined, freshCheese+brined (Testouri), cacioricotta+ricotta and burrata+stracciatella. `also` links in families outside the disc were left untouched.

## How the cheeses were sorted

First pass: a keyword and milk heuristic made the first cut. A Haiku fleet then checked every catch-all cheese, plus the alpine, cheddared and washedCurd cheeses for `cooked`: 32 batches of 35, no network. The fleet changed the family of 187 of the 874 catch-all cheeses and the cooked level of 123 cheeses. About 150 verdicts were spot-checked by hand and 13 were overridden. Fromages forts and Tupí moved to processed, kurut and trnič to sourMilkCheese, Touaregh to sunDried and Brossa to ricotta, and Cheese curds stayed cheddared.

Second pass, splitting tomme: a region and keyword heuristic made the first cut, then a Haiku fleet ran 14 batches of 33 over 460 cheeses (tomme plus the warmed alpine cheeses), again with no network. It changed 78 families and moved about 20 cheeses back to the sheep's-cheese and Gouda-type families. All 78 changes were checked by hand and look sound; 6 small fixes were made. Italian cheeses from the mountain split went to italianMountain, and the sheep's cheeses were then split by region into pecorinoType (Italy) and ovinePressed (everywhere else). Prompts, definitions and outputs are in the session scratchpad (`cheese-fleet/`, `tomme-fleet/`).

## Left open

- Families still over 150: freshCheese 220, washed 159 and bloomy 154. All three existed before this work.
- Of the regional families, farmhousePressed (24) and northEastPressed (28) are the loosest groupings.
- The `components/` side: the inventory specimens `extraHard` and `rennetCurd` (tulum, steamed, brined) still point at a node that no longer exists or at a filtered child list.
- Reconcile: no hashes were stamped. 250 of 627 drawn arrows are stale, against 231 of 615 at the start. Removing the groups restored the original chain hashes, so the 23 arrows that went stale in the first pass (bloomy, washed, insect and their variants) are fresh again. Compared with the start, only these arrows are newly stale, and only because of the drain step folded into freshCheese: rennetCurd--freshCheese, freshCheese--jibnehArabieh, freshCheese--mato, freshCheese--queijoMinasFrescal and freshCheese--renost. 32 more stale arrows with records are renames of arrows that were stale at the start (hard--, semiHard--, soft--, extraHard--, alpine-- variants and so on); their records moved with them and keep the old hash. 15 new arrows have no record: rennetCurd--<13 new pressed families>, rennetCurd--stracchinoType and rennetCurd--softGoat.
