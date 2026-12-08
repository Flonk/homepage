# Cheese as a subdiagram: what we have, how cheese is classified, how to lay it out

Research only; nothing in the repo was changed. Data counts are from the working tree on 2026-12-03
(`src/content/series/milk/data/nodes/*.json` and `data/built/graph.json`). The throwaway analysis scripts and per-cheese attribute dump were not kept.

---

## 0. TL;DR

- We have **far more than "hundreds"**: **2,343 cheese records** (example nodes with a `family`), in **38 families**,
  from 120 countries. Only **291 of them are drawn on the canvas today** (the rest live in family panels / "everyone" lists:
  2,163 ids across the cheese families' `everyone` arrays). The canvas cheese region is ~395 nodes (cheese-ish
  subtrees incl. families and hubs), ~35% of the whole graph (1,141 nodes).
- Our `family` field **mixes three axes**: make-process families (bloomy, washed, blue, alpine, cheddared, washed-curd,
  pasta filata, brined …), coagulation families (lactic, plant, sour-milk, acid-heat: paneer/chhena/quark …),
  and **hardness bins used as a catch-all** (semiHard 471, soft 203, hard 188, extraHard 12 = **874 = 37%** of all
  cheeses, plus freshCheese 204). That residue is the main thing that stops cheese being a clean process tree.
- Attribute completeness is ~55–67%: `firm` 67%, `days` 61%, `beasts` 64%, `setting` 57%, `rind` 55%;
  all five present on 1,176 (50%), none on 468 (20%). 1,406 records are flagged `estimated`.
- **Top recommendation**: a **radial process tree** (coagulation ring → make family ring → leaf pills),
  with the hardness catch-alls re-split into make families (tomme / pecorino-Manchego / stracchino-type …),
  firmness as the radius-within-sector or pill tint, milk species as a badge, and `also` as a second, dashed short
  arc rather than duplication. Canvas leaves stay ~250–350 (the current "examples"); the long tail stays in panels.
  Details and two alternatives in §4.

---

## 1. What the repo actually has

### 1.1 Where cheese lives

- `data/nodes/<id>.json`: one file per product (3,554 files). Cheeses are nodes with `example: true` and a
  `family: <familyNodeId>`; an optional `also: <familyNodeId>` names a second family (76 cheeses).
- Family nodes (e.g. `nodes/blue.json`) carry `table: { across: 'days'|'setting', down: 'firm'|'beast', picks[≤6] }`
  (the ripening grid panel: `components/graph/layout/ripeningGrid.ts`), `niche`, sometimes `cheese: true`, `ripened: true`.
- `data/processes/<from>--<to>.json`: make steps on arrows, e.g. `raw--rennetCurd+sweetWhey`, `rennetCurd--bloomy`,
  `bloomy--camembertDeNormandie`, `lacticCheese--valencay`, `plantCheese--tortaDelCasar`.
- `data/families.ts`: the 13 colour groups; group "Cheese" holds the families listed below, "Acid & heat-set" holds
  quark/paneer/chhena/cottage/cream cheese etc., "Whey" holds ricotta/brunost.
- `data/famous-cheeses.json`: production/fame ranking (USDA NASS, consortia, TasteAtlas); `production` is on only 54 nodes.
- Schema: `components/graph/schemas/node.ts`, enums in `schemas/terms.ts`:
  - `Firm = fresh | soft | semi-soft | semi-hard | hard | extra-hard`
  - `Setting = rennet | rennet-acid | acid | acid-heat | plant | heat` (+ `none` for processed)
  - `Rind = washed | none | natural | bloomy | brine | other | waxed`
  - `Days = [min, max]`, `Beasts = [species…]`, `Protected = PDO | PGI | TSG`, `regions = [ISO2…]`, `place {lat,lon,…}`,
    `composition {fat, fatInDryMatter, moisture, pH…}`, `confidence high|medium|low`, `estimated: true`.

### 1.2 The current tree shape (built graph)

```
raw ─┬─ rennetCurd (+ sweetWhey)  ── 19 families: alpine, bloomy, blue, brined, cheddared(→processed), extraHard,
     │                               freshCheese, grilling, hard, insect, lumpCheese(→bryndza), pastaFilata(→stracciatella),
     │                               semiHard, soft, steamedCheese, sunDriedCheese, tulum, washed, washedCurd
     ├─ lacticCheese
     └─ plantCheese
pasteurised ─ chhena, creamCheese …   quark ─ sourMilkCheese   sweetWhey ─ ricotta
```

Depth from `rennetCurd` to leaf is only 2 (family → cheese); from `raw` the deepest chain is 7.
`rennetCurd` fans out to 19 families and **205 drawn cheeses**; it is the "enormous subtree".

### 1.3 Counts per family (all records / drawn on canvas)

Grouped by the coagulation they belong to (derived from where the family hangs in the tree, checked against `setting`):

| Coagulation | Family | records | on canvas |
|---|---|---:|---:|
| **Rennet (1,990)** | semiHard | 471 | 13 |
| | freshCheese | 204 | 13 |
| | soft | 203 | 9 |
| | hard | 188 | 11 |
| | washed | 155 | 18 |
| | bloomy | 150 | 13 |
| | blue | 129 | 10 |
| | pastaFilata (+stracciatella 2) | 121 | 15 |
| | alpine | 116 | 18 |
| | brined | 91 | 10 |
| | washedCurd | 55 | 10 |
| | cheddared | 52 | 13 |
| | extraHard | 12 | 6 |
| | tulum | 12 | 5 |
| | steamedCheese | 9 | 5 |
| | grilling, sunDried, bryndza, lump, insect | 7, 7, 4, 3, 1 | 7, 7, 4, 3, 1 |
| **Lactic / acid (170)** | lacticCheese | 92 | 11 |
| | sourMilkCheese | 34 | 10 |
| | quark, creamCheese, cottageCheese, mish, byaslag | 16, 15, 11, 1, 1 | 6, 4, 6, 1, 1 |
| **Acid-heat (33)** | paneer, cookedCheese, hardChhurpi, buttermilkCheese, chhena, mascarpone | 10, 9, 4, 4, 3, 3 | 7, 9, 4, 4, 3, 3 |
| **Heat / whey (92)** | ricotta, wheyCheese (brunost) | 82, 10 | 11, 10 |
| **Plant (30)** | plantCheese | 30 | 8 |
| **Re-made (28)** | processed | 28 | 2 |

Totals: 2,343 records, 291 on canvas. Note that the canvas currently balances families at ~5–18 picks each,
so the drawn tree is **not** proportional to the catalogue (semiHard: 471 records, 13 drawn).

### 1.4 Attributes per cheese and how complete they are (n = 2,343)

| Attribute | present | missing | notes |
|---|---:|---:|---|
| label | 2,343 | 0 | median 10 chars, p90 20, max 40 (on-canvas set) |
| family | 2,343 | 0 | 38 values, mixed axes (see 1.5) |
| regions | 2,325 | 18 | 120 countries; 96% single-country; IT 561, FR 428, ES 129, GB 115, GR 94, IE 87, CH 58; ~80% European |
| about | 1,742 | 601 | text |
| **firm** | 1,577 | **766** | semi-hard 498, soft 412, fresh 245, semi-soft 214, hard 194, extra-hard 14 |
| **beasts** | 1,509 | **834** | cow-first 856, sheep 365, goat 240, buffalo 35, yak 9, camel/reindeer/donkey 4; 334 mixed-milk |
| **days** | 1,424 | **919** | mid-age: 0 d 178, <7 d 90, <30 d 246, <90 d 542, <180 d 219, <1 yr 111, <2 yr 34, ≥2 yr 4 |
| estimated | 1,406 flagged | | i.e. most `days`/`firm` values are estimates |
| **setting** | 1,331 | **1,012** | rennet 1,054, rennet-acid 116, acid 64, acid-heat 55, plant 25, heat 11, none 6 |
| **rind** | 1,293 | **1,050** | natural 616, none 263, washed 154, bloomy 116, waxed 52, other 47, brine 45 |
| confidence | 1,168 | 1,175 | high 206, medium 497, low 465 |
| aka / wikipedia / picture | 1,023 / 904 / 628 | | |
| place (lat/lon) | 876 | 1,467 | located: hint 485, knowledge 313, guess 78 |
| facts (k/v) | 390 | | free-form; "Making" 67, "Milk" 57, "Rind" 35 … |
| protected | 295 | | PDO 236, PGI 53, TSG 6 |
| also (second family) | 76 | | alpine+washed 14, washed+washed 9 (self-dupes!), lactic+bloomy 8, bloomy+blue 5 … |
| production | 54 | | tonnes |
| composition | 28 | | FDM 13, fat 12, moisture 10, pH 7 → **MFFB is not computable** for >98% |
| raw | 39 | | raw-milk flag; very sparse |

Completeness of the five facet attributes (firm, setting, rind, beasts, days): all five 1,176; four 40; three 125;
two 185; one 349; **none 468**. Gaps are worst in the catch-all families: semiHard is missing firm 150, setting 181,
rind 207, beasts 156, days 180; freshCheese misses setting 120, rind 139; hard misses rind 121, setting 113.
Process families are better (washedCurd, steamed, plant, chhena near-complete).

Cheap wins: `setting` is **inferable from the family** for ~all of the 1,012 gaps (rennet for every rennet-curd
family; acid for quark/sour-milk; acid-heat for paneer/chhena; heat for whey cheese; plant for plantCheese), and
`rind` is inferable for bloomy/washed/brined (~110 gaps). So real gaps after inference: rind ~900, firm 766,
beasts 834, days 919.

### 1.5 Data smells that matter for a classification

- **Hardness bins as families**: semiHard/soft/hard/extraHard (874) + freshCheese (204) = 1,078 = 46% of records are
  classified by texture, not by make. Inside them: `hard` is 106/188 sheep (pecorino/Manchego/Idiazábal = a real make
  family, "ovine pressed"), `semiHard` is 235 natural rind + 16 waxed, IT 155 / FR 62 / ES 53 (tommes, Asiago-like,
  Mahón, Cantal …), `soft` is IT 66 / FR 65 (stracchino/robiola/crescenza and French soft goat/cow).
- **`firm` disagrees with family name** in places: semiHard has 34 semi-soft, 11 hard, 6 soft; freshCheese has 2 hard,
  1 extra-hard; extraHard has 4 "hard". Fine for facets, confusing if a ring is labelled by hardness.
- **Lactic-set ripened goat cheeses** (Valençay, Sainte-Maure, Crottin) sit under `lacticCheese` with `rind` natural 33,
  bloomy 8 — they are both "lactic" (coagulation) and often "bloomy/geotrichum" (ripening).
- **`also` self-references**: washed+washed 9, bloomy+bloomy 1, plantCheese+plantCheese 1 (no-ops to clean up).
- **Alpine vs washed**: 20 alpine have `rind: washed` and 14 alpine carry `also: washed` (Gruyère, Comté, Appenzeller are
  smear-ripened Alpine wheels) — the classic multi-membership case.

---

## 2. Cheese classification schemes

Two kinds of scheme exist. **Process-based** schemes split on make steps (coagulant → heat/wash/stretch/cheddar →
ripening agent), so they map onto our product-derivation arrows. **Attribute-based** schemes (firmness, fat, rind look,
species, origin) are facets: good for colour, badges, rows of a grid, bad as the branching of an arrow tree.

### 2.1 Legal / standards schemes (attribute-based)

**Codex General Standard for Cheese, CXS 283-1978 (rev. 2013)**: <https://www.fao.org/input/download/standards/175/CXS_283e.pdf>

- *Term 1, firmness by MFFB* (moisture on fat-free basis = moisture / (total − fat) × 100):
  extra hard < 51 %, hard 49–56 %, firm/semi-hard 54–69 %, soft > 67 % (bands overlap on purpose).
- *Term 2, ripening*: ripened, mould ripened (interior and/or surface), unripened/fresh, in brine
  (brined and unripened cheeses have their own standards, CXS 208-1999 and CXS 221-2001).
- The two terms combine into a name: the standard's own example is "mould ripened firm cheese" for a Danablu-like cheese.
- *Fat in dry matter* (optional label term): high fat ≥ 60 %, full fat 45–60, medium fat 25–45, partially skimmed 10–25, skim < 10.
- Fit for us: our `firm` enum is this axis plus `fresh` and `semi-soft`; we cannot compute MFFB (composition on 28 records).
  Ripening term ≈ our `rind` + family. Codex is explicitly a facet scheme.

**US 21 CFR Part 133**: a closed list of ~70 named standards of identity, plus residual categories by moisture:
hard ≤ 39 % (§133.150), semisoft > 39–50 % (§133.187), soft ripened (§133.182); Parmesan ≤ 32 % moisture, ≥ 10 months
(§133.165). <https://www.law.cornell.edu/cfr/text/21/part-133/subpart-B>. A legal list, neither tree nor facet; useless for layout.

### 2.2 Older scientific taxonomies (mixed)

- **Walter & Hargrove, *Cheeses of the World* (1972)**: >400 varieties; **18 types by production method, grouped by
  moisture** (very hard / hard / semi-soft / soft): process first, texture second.
  Secondary source: <https://en.wikipedia.org/wiki/Types_of_cheese>.
- **USDA Handbook 54, *Cheese Varieties and Descriptions*** (1953, rev. 1969): 400+ cheeses, alphabetic, with grouping by
  ripening agent (bacteria / mould / surface organisms / combination / unripened).
  <https://www.govinfo.gov/content/pkg/GOVPUB-A-PURL-gpo18042/pdf/GOVPUB-A-PURL-gpo18042.pdf> (summary only, not verified).
- **Sandine & Elliker (1970)** (>1,000 varieties), **Burkhalter / IDF Bulletin 141 (1981)**, **Walstra** (starter
  cultures × moisture): cited in the same overview; their exact axes could not be verified online in this pass.
- Takeaway: classic taxonomies settle on **texture + ripening agent** as the two axes, with no clean hierarchy.

### 2.3 Technology "family" schemes (process-based, closest to our arrows)

- **Fox, Guinee, Cogan & McSweeney, *Fundamentals of Cheese Science*, ch. "Principal Families of Cheese"** (Springer 2017):
  top split on **coagulation: rennet / acid / heat-acid**, then families by technology and microflora; the authors stress
  no scheme is fully satisfactory. <https://rd.springer.com/chapter/10.1007/978-1-4899-7681-9_3>,
  <https://research.ucc.ie/en/publications/diversity-and-classification-of-cheese-varieties-an-overview/>.
  Their *Cheese: Chemistry, Physics and Microbiology* vol. 2 is organised by variety families (Cheddar, Dutch, Swiss,
  Iberian, Italian, Balkan, Middle-Eastern, mould-ripened …) <https://shop.elsevier.com/books/cheese-chemistry-physics-and-microbiology-volume-2/fox/978-0-12-263653-0>.
- **Tetra Pak Dairy Processing Handbook / Guelph cheesemaking ebook** (explicitly "according to process procedures",
  not water, colour, fat, moulds or region) <https://www.tetrapak.com/en-gb/solutions/categories/cheese-whey/cheese-types>,
  <https://books.lib.uoguelph.ca/cheesemakingtechnologyebook/chapter/cheese-families/>. Eight families:
  1 acid fresh (cottage, quark, cream cheese) · 2 rennet fresh (queso fresco, halloumi) · 3 heat-acid (ricotta, paneer) ·
  4 soft-ripened (feta, Camembert, Brie, blue: strong acidification, slow cut) · 5 semi-hard washed-curd (Gouda, Edam,
  Colby, Havarti) · 6 hard low-scald (Cheddar, Jack, pasta filata) · 7 hard high-scald (Parmesan, Romano, Swiss) ·
  8 cast/UF feta. Flat list; rind/mould are not split.
- **Microbiology Spectrum review "Cheese Classification, Characterization, and Categorization: A Global Perspective"**
  (ASM, in *Cheese and Microbes*, 2014; authors per my recollection Almena-Aliste & Mietton, unverified here):
  groups → classes → families, driven by **acidification/demineralisation, moisture and pH at moulding**, stating the
  criteria are not independent so categories overlap. <https://journals.asm.org/doi/10.1128/microbiolspec.cm-0003-2012>.
  This is the "lactic ↔ mixed ↔ rennet" continuum of French dairy technology (pâtes lactiques / mixtes / présure), which
  is exactly our `setting` enum (`acid` / `rennet-acid` / `rennet`).
- **Paul Kindstedt** (*American Farmstead Cheese*, 2005; UVM): families built on how much calcium the curd loses
  (acid at draining) and how much moisture it keeps; his washed-rind/white-mould demineralisation papers support that axis
  <https://www.uvm.edu/sites/default/files/Department-of-Nutrition-and-Food-Sciences/CV/Paul_S_Kindstedt_CV.pdf>.
  The often-quoted family list (lactic, bloomy, washed, Alpine, Cheddar, Gouda, tomme, blue, pasta filata, feta) could not be
  verified from the book text in this pass.
- **Bronwen & Francis Percival, *Reinventing the Wheel* (2017)**: reportedly contains a "Tree of Cheese" that branches on
  make steps (drainage → lactic acid → ripening). Structure not verified (source page 403):
  <https://nxtbook.com/nxtbooks/winespirits/201709/index.php?startid=51>. Worth buying/reading if we want a published
  make-step tree to cite.

### 2.4 Culinary / retail schemes (mostly attribute-based)

- **French "huit familles"**: pâtes fraîches · molles à croûte fleurie · molles à croûte lavée · persillées ·
  pressées non cuites · pressées cuites · chèvre · fondus. Mixed axes: curd (pressed, cooked), rind flora, species (chèvre),
  post-processing (fondu); no pâte filée. Hybrids keep their *paste* family (Reblochon, Morbier → pressée non cuite;
  Comté, Beaufort → pressée cuite; rind ignored).
  <https://ent2d.ac-bordeaux.fr/disciplines/hotellerie/wp-content/uploads/sites/46/2019/03/16-LES-FROMAGES-FRANCAIS-Eleves.pdf>,
  <https://www.tetrapak.com/fr-be/solutions/categories/cheese-whey/cheese-types>.
- **Italian teaching scheme**: coagulation (acid/rennet) → consistency (soft/hard) → curd cooking (raw / semi-cooked ~48 °C:
  Fontina, Montasio / cooked: Parmigiano, Emmental) → pasta filata as its own technology
  <https://www.unife.it/farmacia/lm.ctf/insegnamenti-dellordinamento-2005/mini-siti-a-a-2012-2013/chimica-degli-alimenti-e-integratori-alimentari-a-a-2012-2013/materiale-didattico/Formaggio_2013.pdf/>
  (snippet only). The **cooked/semi-cooked/raw curd** split is the cleanest way to break up our semiHard/hard residue.
- **Juliet Harbutt, seven types** (*World Encyclopedia of Cheese*): fresh · aged fresh · soft white · semi-soft (incl. washed,
  Edam, Gouda) · hard · blue · flavour-added. Rind-appearance driven; blue and flavour-added are overlays that win over
  the base type. <https://www.rnz.co.nz/national/programmes/ninetonoon/audio/20149066/world-cheese-authority-juliet-harbutt>.
- **Culture magazine "how to identify a cheese style"**: nine styles (blue, bloomy, pasta filata, Alpine, cheddar-like, fresh,
  grana/grating, processed, washed-rind); Alpine is its own style despite washed rinds.
  <https://culturecheesemag.com/cheese-iq/how-to-identify-cheese-style/>.
- **Wheels**: Pop Chart Lab cheese wheel (66 cheeses, texture × milk) <https://coolinfographics.com/blog/2014/1/8/the-charted-cheese-wheel.html>;
  Cheese Science Toolkit types chart <https://www.cheesescience.org/cheesetypes.html>.
- Not covered in depth (no budget left / sources not reachable): Patrick Rance, Steven Jenkins, Max McCalman, Murray's,
  cheese flavour wheels (one flavour paper builds its tree on flavour similarity, a third principle unrelated to make).

### 2.5 What this means for us

| Scheme | Root split | Process tree? | Overlap handling | Matches our fields |
|---|---|---|---|---|
| Fox/McSweeney, Tetra Pak, Guelph | coagulant | yes (shallow) | one family per cheese | `setting` + `family` |
| ASM / French technology | lactic ↔ mixed ↔ rennet, demineralisation | yes | admits overlap | `setting` |
| Italian | coagulant → firmness → curd cooking → filata | yes | single | needs new `cooked` |
| French 8 familles | paste + rind + species | partly | paste wins over rind | `rind`, `firm`, `beasts` |
| Harbutt 7 / Culture 9 | rind look / style | no | overlays (blue wins) | `rind`, `family` |
| Codex | MFFB firmness × ripening × FDM | no (facets) | combinatorial name | `firm`, `rind`, (`composition`) |
| Walter & Hargrove | process (18) then moisture | 2-level | single | `family`, `firm` |

Every published scheme assigns **one primary family per cheese** and treats rind/mould/species as secondary. The
consensus root is **coagulation**; the consensus second level is a **make family** defined by one decisive step
(mould, smear, wash curd, cheddar, stretch, brine, cook/scald, press). That is a product-derivation tree, i.e. our
existing arrows, as long as the hardness catch-alls are replaced by make families.

---

## 3. Layout options for a circular subdiagram

### 3.1 Constraints from our visual language

- Nodes are **upright, horizontal pills** (median label 10 chars, p90 20, max 40). Arrows are **thick, width grows with
  downstream count**, and carry **step labels / process cards**. Families have **ripening-grid panels** (days × firm/beast).
- The cheese subdiagram should read as *one more product subtree* at the canvas scale (a single "cheese" node/region from
  outside), and as a proper tree inside.
- Upright pills on a ring are the binding constraint. A pill of width w on a circle of radius R costs ≈ h (≈ 18–24 px)
  of arc at 3 and 9 o'clock, but ≈ w (≈ 80–130 px) at 12 and 6 o'clock. A single ring of upright pills at R = 500 holds
  only ~40–60 labels (vs ~220 rotated labels at 14 px/label); ~300 upright labels need either several staggered rings,
  or wedge-shaped *blocks* of stacked pills per family (which is what `layout/polarBlock.ts` already does for the main graph).
- Area budget (rough): 300 pills × (≈100 × 36 px incl. gaps) ≈ 1.1 Mpx². At 50% fill that is a circle of R ≈ 830 px; at
  35% (more air, arrows) R ≈ 1,000 px. Showing all 2,343 records on canvas would need R ≈ 2,300–2,800 px: not viable
  with readable pills, so **the canvas keeps a curated ~250–350 and the panels keep the long tail** (as today).

### 3.2 Options

| Layout | How it would look for cheese | Upright pills | Space fill in a circle | Arrows + step labels | Verdict |
|---|---|---|---|---|---|
| **Radial process tree** (radial Reingold–Tilford / `d3.cluster`, phylogenetic circular tree) | centre = curd; ring 1 coagulation; ring 2 make family; leaves outermost | Poor if leaves sit on one ring; good if leaves are stacked in per-family wedge blocks | Medium (empty wedges between rings) | **Native**: every edge is a real make step, width = downstream count | **Best fit** with block leaves |
| **Sunburst / radial icicle** (Stasko & Zhang 2000) | rings of arcs; leaves as thin outer slices | Leaves get rotated or hidden; 1 slice ≈ 14 px arc at best | **Full** | None (adjacency replaces arrows) | Good as an inner "legend ring" (coag + family), not for leaves |
| **Circle packing** (Wang et al. 2006, d3.pack) | cheese circle → family bubbles → pills | Good (horizontal text in each bubble's middle chord) | ~55–75% (circles in circles) | Weak: arrows only to bubble rims | Strong runner-up; R ≈ 1,100–1,300 px for 300 pills |
| **Balloon / bubble tree** (Melançon & Herman 1998) | each family a disc hung around the parent's rim, recursively | Good | Poorer than packing (sized by extent) | Yes: short spokes from parent centre to child disc | Nice hybrid of packing + tree |
| **Facet wheel** (angle = family, radius = firmness or age) | each family a wedge; within it, pills pushed outward by hardness/age | Good with collision relaxation (`forceCollide`) | Uneven (fresh cheeses crowd the hub) | Arrows lose meaning in the radial direction | Great *view*/toggle, not the base layout |
| **Voronoi treemap** (Balzer & Deussen 2005, d3-voronoi-treemap) | organic cells in a circle | Uneven label fit | Full | None | Clashes with pill style; non-deterministic; skip |
| **Hierarchical edge bundling** (Holten 2006) | leaves on a circle, cross-links bundled through the tree | Only with rotated leaf labels | n/a | For cross-links only | Only for the 76 `also` links, if at all |

Sources: radial/phylogenetic labelling in iTOL (labels rotate with the leaf; STRAIGHT_LABELS / ALIGN options;
font auto-shrinks rather than resolving collisions) <https://itol.embl.de/help.cgi>; yFiles radial layout label
modes <https://docs.yworks.com/yfiles-html/dguide/layout/radial_layout.html>; Stasko & Zhang, focus+context radial
space-filling hierarchy views <https://faculty.cc.gatech.edu/~john.stasko/papers/infovis00.pdf>; Wang et al., circle
packing for large hierarchies, CHI 2006 <https://bibtex.github.io/CHI-2006-WangWDW.html>; Balzer & Deussen, Voronoi
treemaps <https://graphics.uni-konstanz.de/publikationen/Balzer2005VoronoiTreemaps> and the d3 plugin (convex clip
polygon, so a sampled circle works) <https://github.com/kcnarf/d3-voronoi-treemap>; Holten, hierarchical edge bundles
<https://research.tue.nl/nl/publications/hierarchical-edge-bundles-visualization-of-adjacency-relations-in-hierarchical-data/>;
Melançon & Herman, balloon/circular drawings of trees <https://ir.cwi.nl/pub/4602>; label-overlap as the main
readability metric for trees, Gray et al. 2023 <https://arxiv.org/pdf/2305.09925>.

### 3.3 Precedents

- **SCA/WCR Coffee Taster's Flavor Wheel**: three-ring sunburst, general → specific, ~110 leaves; legible because the
  outer ring is short words and there are only three rings <https://www.sca.coffee/research/coffee-tasters-flavor-wheel>,
  <https://pmc.ncbi.nlm.nih.gov/articles/PMC5215420>.
- **Pop Chart Lab "Charted Cheese Wheel"**: 66 cheeses on a wheel sorted by texture and milk
  <https://coolinfographics.com/blog/2014/1/8/the-charted-cheese-wheel.html>.
- **Cheese Science Toolkit** interactive types chart (firmness × mould/rind) <https://www.cheesescience.org/cheesetypes.html>.
- Readable radial precedents top out at ~60–110 leaves. 300 is 3–5× denser, which argues for (a) leaves as stacked
  blocks, not a single ring, and (b) keeping the tail in panels.

### 3.4 What the layout agent's capacity math says (estimates, untested)

- Rotated leaf labels: ≥ 14 px arc each (≥ 18 px comfortable): R 500 → ~220, R 700 → ~310, R 900 → ~400 leaves.
- Max ~4 rings (3 hierarchy + 1 leaf); inner arcs need ≥ ~90 px chord for an upright pill, so a 20-family ring needs
  R ≥ ~300 px.
- Upright text without rotation: packing/balloon at R ≈ 1,100–1,300 px for 300 pills; or wedge blocks at R ≈ 850–1,000 px.

---

## 4. Recommendations

### 4.0 Scope of the subdiagram (applies to all three)

- **Inside the cheese disc**: everything under `rennetCurd`, plus `lacticCheese`, `plantCheese` and `processed`
  (the families.ts "Cheese" group plus lactic and plant set). That is **2,140 records, ~226 drawn today**.
- **Left in the main graph**: the "Acid & heat-set" group (quark, cottage, cream cheese, paneer, chhena, sour-milk cheese …)
  and "Whey" (ricotta, brunost). They hang off different parents (curd, pasteurised, quark, sweetWhey); pulling them in
  would force long arrows into the disc. Optionally show them as a thin outer "cousins" arc on the disc rim facing their parents.
- **From outside**, the disc is one big node; the incoming arrows are `raw/pasteurised → rennet curd`, `→ lactic`, `→ plant`.
  The main polar layout (`layout/polar.ts`) then only has to place one large circle instead of a 200-node fan.
- **Leaves on canvas stay curated** (~220–320, the current `example` picks plus table picks); the 2,000-record tail stays
  in the family panels/ripening grids. Showing all records is ~R 2,500 px of pills: not a readable target.

### 4.1 Rank 1 — Radial make tree with wedge blocks ("process wheel")

**Driver axis: coagulation → make group → make family → cheese.** Every edge is a real make step, so arrows, widths and
step labels keep their meaning.

```
cheese disc (centre: curd)
├─ rennet ............................................... 1,990 records
│   ├─ eaten fresh       freshCheese 204, grilling 7, lump/bryndza 7                  ~218
│   ├─ stretched         pastaFilata 121, steamedCheese 9                             ~130
│   ├─ brined / in skin  brined 91, tulum 12                                          ~103
│   ├─ soft & surface    bloomy 150, washed 155, blue 129, *stracchino-type ~169,
│   │                    *soft goat ~34, insect 1                                     ~638
│   ├─ pressed           *tomme ~473, *ovine (pecorino/Manchego) ~174,
│   │                    washedCurd 55 (+*~15 waxed), cheddared 52                    ~769
│   └─ pressed & cooked  alpine 116, *grana ~9 (+extraHard)                           ~125
│       (+ sunDried 7 as a small odd branch)
├─ lactic ............................................... lacticCheese 92
├─ plant ................................................ plantCheese 30
└─ re-made .............................................. processed 28
   (* = new sub-family carved out of semiHard/soft/hard/extraHard; counts from a first heuristic on beasts + rind,
    see 4.4; they need a per-cheese pass)
```

Geometry:
- Ring 1 (coagulation, 4 nodes) at r ≈ 150–200; ring 2 (6 make groups, rennet only) at r ≈ 300–350; ring 3 (~22 families)
  at r ≈ 450–550, all as normal upright pills; a 22-pill ring at r 500 has ~140 px of arc each, enough for upright pills
  except at the poles, where the polar block code already staggers.
- Leaves: **not one ring**. Each family owns an angular wedge sized by its drawn leaf count; leaves are stacked as upright
  pill rows inside the wedge (the `polarBlock` approach), r ≈ 600–950. ~300 pills → disc R ≈ 900–1,000 px.
- Arrow widths: `count` = downstream leaves. Decide whether width shows **catalogue size** (2,140 records; rennet would be
  15× lactic, truthful about the world) or **drawn size** (balanced). Suggest catalogue size on log scale for the
  coagulation and make-group arrows, drawn size below.
- Step labels on arrows, one per edge: rennet → "rennet, cut, drain"; → stretched "stretched in hot water";
  → brined "salted in brine"; → soft & surface "unpressed, ripened by moulds/smear"; → pressed "pressed";
  → pressed & cooked "curd cooked ~50–55 °C, pressed"; family edges carry the decisive step (white mould sprayed,
  rind washed with brine, blue pierced, cheddared, curd washed …). Most already exist in `data/processes/rennetCurd--*.json`.

Secondary encodings:
- **Order inside a wedge by age** (`days` midpoint): youngest nearest the hub, longest-aged at the rim. "Further from milk
  = more transformed" reads naturally and reuses the ripening-grid data (256/291 drawn leaves have `days`).
- **Pill tint = firmness** (6-step ramp within the group colour; 259/291 drawn have `firm`). Keeps hardness visible
  without making it a branch.
- **Milk badge**: small dot/letter for cow/sheep/goat/buffalo/yak (255/291 drawn); mixed milks as stacked dots.
- **PDO/PGI/TSG mark** (109 drawn), and origin as a 2-letter code only in hover/panel (80% European: as a position it would
  just make Europe one huge wedge).

Ambiguous / multi-family cheeses (76 `also`, ~30 after cleaning):
- **Primary family = the most decisive, latest make step**, with a fixed precedence so the data is consistent:
  blue (interior mould) > stretched > brined > bloomy / washed (surface) > cheddared / washed curd > cooked > pressed > fresh.
  Coagulation is level 1 and is never crossed (a lactic bloomy goat log stays under lactic).
- Then the secondary trait is just an **attribute badge** (`rind: washed` on Gruyère/Comté/Appenzeller; `rind: bloomy` on
  Valençay). That makes the 14 `alpine + also washed` and the 9+1+1 self-referencing `also` redundant.
- For the few genuine cross-family hybrids (blue-brie/Cambozola, bloomy+blue 5, blue+bloomy 2, pastaFilata+brined 2 …),
  draw a **thin dashed "also" arc** to the other family pill (not a duplicate leaf). Hierarchical edge bundling is overkill
  at ~10–30 links.

Why first: it is the consensus of the technology literature (coagulation first, then one decisive step), it is a strict
tree (fits arrows + widths + step labels unchanged), it fixes the 46% hardness-bin problem, and it scales to ~300 upright
pills in R ≈ 1,000 with existing block code.

### 4.2 Rank 2 — Packed family bubbles (balloon / circle-packing hybrid)

**Same tree as 4.1**, but drawn as nesting instead of spokes: disc → coagulation bubbles → make-group bubbles → family
bubbles, with leaf pills packed in rows inside each family bubble (rounded-rect packing, not d3.pack circles).

- Arrows only for the top two levels (centre → coagulation → make group), as short spokes with step labels; family
  membership is shown by containment, so leaf arrows vanish (a big visual-noise win: ~300 fewer arrows).
- Every label upright and horizontal; no polar crowding at 12/6 o'clock.
- Cost: ~25–40% more area (R ≈ 1,100–1,300 for 300 pills), and it breaks the "every product has an arrow" grammar of the
  rest of the graph, so it reads as a *catalogue* rather than a derivation.
- Same secondary encodings as 4.1 (tint = firmness, milk badge, PDO mark); inside a bubble, rows sorted by age top→bottom.
- Choose this if the tree-with-arrows version is too dense at the leaf level.

### 4.3 Rank 3 — Facet wheel ("hardness/age wheel"), best as a toggle view

**Angle = make family** (same wedges as 4.1), **radius = log ripening days** (or firmness, fresh at the hub, extra-hard at
the rim). Leaves are positioned by data, relaxed with collision avoidance.

- Turns the disc into a chart: concentric guide rings at 1 wk / 1 mo / 3 mo / 1 yr / 2 yr, like the ripening grid
  but polar. Instantly shows "bloomy are young, alpine and grana old, blue in the middle".
- Weak as the base layout: fresh cheeses (178 at 0 days, 90 under a week) crowd the hub; no arrows; needs complete `days`
  (919 records missing overall, 35 of the drawn set).
- Good as an animated alternate state of the same pills (tree positions ↔ facet positions), consistent with the way the
  deck visualisations toggle.

### 4.4 Data we would need to add or fix

| Need | Field | Affected | How |
|---|---|---:|---|
| Make sub-family for the hardness catch-alls | new `make` (or re-point `family`) — tomme, ovine pressed, stracchino-type, soft goat, gouda-type, grana | 874 (semiHard 471, soft 203, hard 188, extraHard 12); optionally freshCheese 204 | heuristic first cut (tomme ~473, ovine ~174, stracchino ~169, soft goat ~34, gouda ~15, grana ~9), then per-cheese check (Haiku fleet, small batches, spot-check) |
| Curd cooking | new `cooked: raw \| semi \| cooked` | ~894 pressed cheeses (alpine, hard, semiHard, extraHard, cheddared, washedCurd) | Italian/French scheme; mostly knowable from family + country |
| Make group | derived, no new data | all | mapping table family → group (4.1) |
| Coagulation | `setting` | 1,012 missing | inferable from family for nearly all (rennet families → rennet; lactic → rennet-acid/acid) |
| Rind | `rind` | 1,050 missing (~900 after inferring bloomy/washed/brine families) | needed only if rind becomes a badge |
| Firmness | `firm` | 766 missing (32 drawn) | for tint; drawn set first |
| Milk | `beasts` | 834 missing (36 drawn) | for badge |
| Age | `days` | 919 missing (35 drawn); 1,406 `estimated` | for ordering / facet wheel |
| Cleanup | `also` | 11 self-refs, 14 alpine+washed redundant, bloomy↔blue inconsistent (5 vs 2) | apply the precedence rule |
| MFFB (Codex firmness) | `composition.moisture`+`fat` | 2,315 missing | not worth it; keep categorical `firm` |

Priority: only the **drawn set (~226 in scope)** needs to be complete for the layout; it is already ~88% complete on
firm/beasts/days. The structural work is the `make` re-split of the catch-all families, which also improves the panels
(a 471-row "semi-hard" grid becomes 3–4 grids of 50–200).
