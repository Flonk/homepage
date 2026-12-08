# Test suite: small subtrees of the milk graph

Generated from the real data (src/content/series/milk/data/built/graph.json, run through buildProductTree from layout/tree.ts so synthetic branch points are exactly what the layout sees). JSON twin: test-subtrees.json next to this file (array of {id, why, tree}).

## How the data models things (what a packer must know)

- Graph: 1141 nodes, 1139 links, pure tree (no node has 2 parents; 2 parentless roots hang under "raw" = "Milk"). Whole tree incl. synthetic hubs: 1194 nodes, depth 12, 235 internal nodes, 959 leaves. Root "Milk" (id raw) has 12 children; three hold nearly everything (subtrees of 444, 354 and 352 nodes).
- **Example leaves (n.example, 847 of 1141)**: named real-world products (Peda, So, Palkova). Always leaves, never have children. Sorted after non-examples, ordered by rank. 456 have a photo (n.image), 391 do not. Dedicated rendering (small cards/chips); inside a PANEL they sit in the table.
- **Product nodes (non-example)**: have label, optional photo (84 of the non-example non-hub nodes have none), may have children. "Khoa sweets" is a plain product node whose children are all examples; it is not synthetic. The node field "named" lists its example names.
- **Process steps on edges**: edge parent->child carries the child's how.holds[] (each: title with emoji, said = time/temp, done, note), plus the shared split holds when the child is a split output. Step-count distribution over non-hub nodes: 0 steps 764, 1 step 152, 2 steps 99, 3 steps 77, 4+ steps 27 (max 6). Steps appear on examples too (168 examples have steps; So = 🔥 BOIL DOWN). Step lists in the suite are written as "TITLE said".
- **Synthetic hubs (n.hub, label-less branch points, 53 total)**: 
  - bunch (34): siblings that share a group tag (n.groups, e.g. "dishes", "long-life milks") or a common leading step get a bunch hub; bunch edges may carry the shared step (they show as step on the hub). Only created when it covers fewer than all siblings (else the parent is used directly).
  - split (19): one process with 2 outputs (e.g. cream -> butter + churn liquid); the hub carries the whole shared card chain (how.holds) and both outputs hang off it. The output may have a short output label (node.step, e.g. "the whey", 38 nodes).
  - Bunches can nest (bunch under bunch, up to 3 deep) and can contain splits.
- **Ghost / link nodes (n.link, 8)**: a node that points to another node elsewhere (e.g. "Acid whey" under skyr split -> acidWhey). Always leaves in their position; the only "shared node" mechanism. Not a second parent.
- **Duplicates by label (15 pairs)**: separate nodes with the same label (ids xyz / xyz2, e.g. Bryndza>Bryndza, Cottage cheese, Paneer, Ricotta, Tulum, Chhena, Mish...): a product node with an example child of the same name; plus several "Acid whey"/"Buttermilk" ghost-ish variants. Names collide, ids do not.
- **Panels (22 nodes, n.panel + n.table)**: cheese-style tables: children (mostly example leaves, a few product nodes such as the sub-panels under Chhena) are laid out in a table (rows e.g. semi-soft/semi-hard/hard), not a normal fan. 5 to 20 children each (alpine 20, washed 18, bloomy 13...). 
- **Rulers (5 nodes, n.scale)**: cream (35 kids, 22 placed), culturedCream (20/11), quark (22/5), skimmedPowder (8/3), mpc (3/3). Children with n.at are positioned by value (fat %, protein %) on a ruler, with unit, to, every. Children without at are normal.
- **Labels**: 44 labels contain explicit line breaks. Longest 48 chars; typical 8-20. Top lengths: 48 "Black and white yuenyeung and malted-milk drinks"; 44 "Component-adjusted, low-fat and non-fat milk"; 43 "Potassium lactobionate (organ preservation)"; 40 "Murciano-Granadina semi-hard goat cheese"; 39 "Bhola / Noakhali artisanal buffalo curd".

## Fan-out histogram (nodes by number of children)

All 1194 tree nodes incl. 53 synthetic hubs; only nodes with at least 1 child are counted (235), 959 are leaves.

| Definition | 1 | 2 | 3-5 | 6-10 | 11-20 | 21+ | total |
|---|---|---|---|---|---|---|---|
| direct children (hubs count as 1 child) | 32 | 60 | 69 | 50 | 22 | 2 | 235 |
| children with hubs flattened (what a parent semantically owns) | 32 | 54 | 70 | 50 | 22 | 7 | 235 |
| non-example product children only (hubs flattened), nodes with >=1 | 19 | 3 | 13 | 5 | 6 | 3 | 49 |

Takeaways: 3-5 children is the mode (69 of 235, 29%), then 2 (60), 6-10 (50) and 1 (32; 27 of those 32 are product -> single example leaf, 5 are product -> product, i.e. chains). Only 24 nodes have more than 10 direct children: 8 panels, 3 rulers (cream 35, quark 22, culturedCream 20), 6 trunk nodes (raw 14, skimmed 13, soured 13, rennetCurd 11, butter 20, yoghurt 18) and just 7 ordinary parents (condensed 18, flavouredMilk 12, iceCream 13, milkCoffee 13, custard 11, buttermilkCheese 11, wheyCheese 11). Flattening hubs pushes 7 trunk nodes to 21+, none of which is a small subtree. So the packer's real job is fans of 2-10 children (about 70% of internal nodes), mostly leaves with plain edges and the occasional group child; 11-20 is a thin tail of panels, rulers and 7 ordinary parents.

Subtree size (nodes in subtree incl. itself) over all 235 internal nodes: size 2: 28, 3: 29, 4-5: 39, 6-10: 54, 11-15: 28, 16-30: 25, 31-60: 9, 61+: 23. About 150 of 235 internal nodes have <= 10 nodes in total, i.e. are "small subtrees".

Depth of small subtrees: nearly all are depth 1 (parent + leaves) or 2 (parent + a few group children + leaves); depth 3 only for lactose/permeate/fermButtermilk-like cases.

## Coverage matrix (suite item -> case)

| Case | Suite ids |
|---|---|
| pure leaf fan 1 | tonedMilk |
| pure leaf fan 2 | kulfi, split:cream:staka,stakovoutiro |
| fan ~5 | ayran, bryndza |
| fan ~10 | milkPudding, dahi |
| fan 13 | milkCoffee |
| fan 15+ | alpine (20, panel), condensed (18, mixed) |
| mixed: 1-3 children with subtrees | khoa, iceCream, chhena, custard, condensed, caseinate |
| edges with cards vs plain | milkPudding (none) vs extraHard (all), dahi/choormog (mixed) |
| group nodes like Khoa sweets | khoa, chhena, custard, iceCream |
| bunch / split hubs | bunch:homogenised..., split:..., lactose, skimmedPowder |
| long names / line breaks | maltedMilk, dahi, caseinate, choormog, condensed |
| chain | wheyCream |
| boundary: child is a big subtree | chhena, condensed, lactose |
| panel | alpine, extraHard |
| ruler | mpc, skimmedPowder |
| ghost / shared node | split:skimmed:rennetCasein,caseinWhey |
| duplicate labels | bryndza |
| no photos / partial photos | choormog, kulfi (photos), ayran |

## The suite (24 subtrees)

Legend: [ex] = example leaf, [photo] = has image, {a > b} = process cards on the edge INTO that node (from its parent), (branch point) = synthetic hub with no label. "Steps" is counted over edges inside the shown subtree (children of root down) and excludes the incoming edge to the root, which is listed separately.

### 1. Kulfi (`kulfi`)

**Why:** Smallest real fan (2 leaves, both photos), root edge has 2 cards (BOIL DOWN > FREEZE) while leaf edges are plain; sits in a nested bunch hub.

- Children: 2 direct (0 hubs, 2 example leaves, 0 products, 0 with their own children); descendants 2; leaves 2; depth 1
- Photos: 2/2 direct children; root itself has photo
- Incoming edge to root: BOIL DOWN > FREEZE
- Edges with cards inside: 0
- Longest name: 13 chars, "Kulfi falooda"

```
Kulfi  [photo]  {BOIL DOWN > FREEZE}
  Matka kulfi  [ex,photo]
  Kulfi falooda  [ex,photo]
```

### 2. Toned milk (`tonedMilk`)

**Why:** Fan of 1: one leaf child whose edge carries a long single card ("ADD skim milk or skim milk powder, and water").

- Children: 1 direct (0 hubs, 1 example leaves, 0 products, 0 with their own children); descendants 1; leaves 1; depth 1
- Photos: 1/1 direct children; root itself has photo
- Incoming edge to root: ADD skim milk or skim milk powder, and water
- Edges with cards inside: 1 (Double-toned milk: ADD skim milk (or skim powder) and water)
- Longest name: 17 chars, "Double-toned milk"

```
Toned milk  [photo]  {ADD skim milk or skim milk powder, and water}
  Double-toned milk  [ex,photo]  {ADD skim milk (or skim powder) and water}
```

### 3. Whey cream (`wheyCream`)

**Why:** Chain parent -> child -> leaf, single kids all the way, a card on every edge (SPIN OFF CREAM, CHURN BUTTER), leaf has no card.

- Children: 1 direct (0 hubs, 0 example leaves, 1 products, 1 with their own children); descendants 2; leaves 1; depth 2
- Photos: 0/1 direct children
- Incoming edge to root: SPIN OFF CREAM 40–50°C
- Edges with cards inside: 1 (Whey butter: CHURN BUTTER 10–13°C)
- Longest name: 25 chars, "Sheep butter from žinčica"

```
Whey cream  {SPIN OFF CREAM 40–50°C}
  Whey butter  {CHURN BUTTER 10–13°C}
    Sheep butter from žinčica  [ex]
```

### 4. Ayran (`ayran`)

**Why:** Leaf fan of 5, all plain edges, mixed photo/no photo, short names; the baseline fan. Parent sits under a group-bunch hub.

- Children: 5 direct (0 hubs, 5 example leaves, 0 products, 0 with their own children); descendants 5; leaves 5; depth 1
- Photos: 2/5 direct children; root itself has photo
- Incoming edge to root: ADD water and salt · ≤1.1%
- Edges with cards inside: 0
- Longest name: 9 chars, "Shaneeneh"

```
Ayran  [photo]  {ADD water and salt · ≤1.1%}
  Doogh  [ex,photo]
  Mastaw  [ex]
  Shaneeneh  [ex]
  Atlama  [ex]
  Chalop  [ex,photo]
```

### 5. Bryndza (`bryndza`)

**Why:** Fan of 5 leaves with a 3-step card on the root edge, one leaf with 2 cards, others plain; has a child with the same name as its parent (Bryndza > Bryndza, ids bryndza/bryndza2): duplicate labels.

- Children: 5 direct (0 hubs, 5 example leaves, 0 products, 0 with their own children); descendants 5; leaves 5; depth 1
- Photos: 4/5 direct children; root itself has photo
- Incoming edge to root: TRIM > GRIND > ADD SALT
- Edges with cards inside: 1 (Slovenská bryndza: WASH > RIPEN ~20°C)
- Longest name: 19 chars, "Bryndza podhalańska"

```
Bryndza  [photo]  {TRIM > GRIND > ADD SALT}
  Bryndza podhalańska  [ex,photo]
  Slovenská bryndza  [ex,photo]  {WASH > RIPEN ~20°C}
  Bryndza  [ex,photo]
  Hutsul sheep brynza  [ex]
  Juhtúró  [ex,photo]
```

### 6. Khoa (`khoa`)

**Why:** The reported ugly case: mixed fan, 3 example leaves (So with BOIL DOWN) + 1 group node (Khoa sweets) which has its own 7-leaf fan. Root edge card HEAT ~80C.

- Children: 4 direct (0 hubs, 3 example leaves, 1 products, 1 with their own children); descendants 11; leaves 10; depth 2
- Photos: 4/4 direct children; root itself has photo
- Incoming edge to root: HEAT ~80°C
- Edges with cards inside: 1 (So: BOIL DOWN)
- Longest name: 18 chars, "Pastillas de leche"

```
Khoa  [photo]  {HEAT ~80°C}
  Khoa sweets  [photo]
    Peda  [ex,photo]
    Mathura peda  [ex,photo]
    Dharwad peda  [ex,photo]
    Barfi  [ex,photo]
    Gulab jamun  [ex,photo]
    Gulisua  [ex]
    Kheersha  [ex]
  Palkova  [ex,photo]
  So  [ex,photo]  {BOIL DOWN}
  Pastillas de leche  [ex,photo]
```

### 7. Milk pudding (`milkPudding`)

**Why:** Plain leaf fan of 10: no cards anywhere, 9 of 10 photos; pure packing density test.

- Children: 10 direct (0 hubs, 10 example leaves, 0 products, 0 with their own children); descendants 10; leaves 10; depth 1
- Photos: 9/10 direct children; root itself has photo
- Incoming edge to root: plain
- Edges with cards inside: 0
- Longest name: 16 chars, "Double-skin milk"

```
Milk pudding  [photo]
  Double-skin milk  [ex,photo]
  Blancmange  [ex,photo]
  Sahlab  [ex,photo]
  Tres leches cake  [ex,photo]
  Far breton  [ex,photo]
  Güllaç  [ex,photo]
  Gypsy tart  [ex,photo]
  Leche frita  [ex,photo]
  Milk kanten  [ex]
  Vla  [ex,photo]
```

### 8. Dahi (`dahi`)

**Why:** Fan of 10 leaves with a 39-char name ("Bhola / Noakhali artisanal buffalo curd") next to 4-8 char names; 2-card root edge, two children with cards.

- Children: 10 direct (0 hubs, 10 example leaves, 0 products, 0 with their own children); descendants 10; leaves 10; depth 1
- Photos: 8/10 direct children; root itself has photo
- Incoming edge to root: HEAT 80–85°C > FERMENT 12–14 h · 22°C
- Edges with cards inside: 3 (Meekiri: FERMENT; Salted lassi: CUT > ADD salt and spices such as cumin; Sweet lassi: ADD water and sugar)
- Longest name: 39 chars, "Bhola / Noakhali artisanal buffalo curd"

```
Dahi  [photo]  {HEAT 80–85°C > FERMENT 12–14 h · 22°C}
  Meekiri  [ex,photo]  {FERMENT}
  Sho  [ex,photo]
  Bhola / Noakhali artisanal buffalo curd  [ex]
  Borhani  [ex,photo]
  Dahi bhalla  [ex,photo]
  Dahi sharbat  [ex]
  Kithul treacle buffalo curd  [ex,photo]
  Raita  [ex,photo]
  Salted lassi  [ex,photo]  {CUT > ADD salt and spices such as cumin}
  Sweet lassi  [ex,photo]  {ADD water and sugar}
```

### 9. Milk coffee (`milkCoffee`)

**Why:** Leaf fan of 13, no cards, 8 photos: the largest non-panel pure leaf fan in the data (nothing non-panel exceeds 13 leaves).

- Children: 13 direct (0 hubs, 13 example leaves, 0 products, 0 with their own children); descendants 13; leaves 13; depth 1
- Photos: 8/13 direct children; root itself has photo
- Incoming edge to root: plain
- Edges with cards inside: 0
- Longest name: 15 chars, "Koffie verkeerd"

```
Milk coffee  [photo]
  Café au lait  [ex,photo]
  Galão  [ex,photo]
  Bạc xỉu  [ex,photo]
  Koffie verkeerd  [ex]
  Meia de leite  [ex]
  Nuss-nuss  [ex]
  Tetero  [ex]
  Eiskaffee  [ex,photo]
  Café con leche  [ex,photo]
  Café com leite  [ex]
  Cappuccino  [ex,photo]
  Latte  [ex,photo]
  Latte macchiato  [ex,photo]
```

### 10. Alpine cheese (`alpine`)

**Why:** Max fan in the data for a leaf fan (20 leaves), PANEL node (cheese table: rows semi-soft/semi-hard/hard), 9 of 20 leaves carry cards. Panel children are drawn in a table, not as a normal fan.

- Children: 20 direct (0 hubs, 20 example leaves, 0 products, 0 with their own children); descendants 20; leaves 20; depth 1
- Photos: 17/20 direct children; root itself has photo
- Incoming edge to root: PRESS > BRINE 0.4–1.2% salt > RIPEN ≥3 months; root is PANEL
- Edges with cards inside: 9 (Emmentaler: RIPEN 30–70 days · 19–24°C; Comté: RIPEN ≥4 months; Appenzeller: RUB; Fontina: RIPEN ≥3 months · 4–12°C · ≥90% humidity; Beaufort: PRESS ~20 h; Gruyère: SMEAR 8–12 days; Jarlsberg: RIPEN ≥3 months; Maasdam: WASH CURD > RIPEN; Tête de Moine: RIPEN ≥75 days)
- Longest name: 25 chars, "Formaggio d'alpe ticinese"

```
Alpine cheese  [photo,PANEL]  {PRESS > BRINE 0.4–1.2% salt > RIPEN ≥3 months}
  Emmentaler  [ex,photo]  {RIPEN 30–70 days · 19–24°C}
  Comté  [ex,photo]  {RIPEN ≥4 months}
  Appenzeller  [ex,photo]  {RUB}
  Raclette  [ex,photo]
  Fontina  [ex,photo]  {RIPEN ≥3 months · 4–12°C · ≥90% humidity}
  Appenzeller Rässkäse  [ex,photo]
  Abondance  [ex,photo]
  Asiago  [ex,photo]
  Beaufort  [ex,photo]  {PRESS ~20 h}
  Graviera  [ex,photo]
  Gruyère  [ex,photo]  {SMEAR 8–12 days}
  Jarlsberg  [ex,photo]  {RIPEN ≥3 months}
  Maasdam  [ex,photo]  {WASH CURD > RIPEN}
  Montasio  [ex,photo]
  Piave  [ex]
  Tête de Moine  [ex,photo]  {RIPEN ≥75 days}
  Vacherin Fribourgeois  [ex,photo]
  Bagòss  [ex,photo]
  Formaggio d'alpe ticinese  [ex]
  Langtang yak cheese  [ex]
```

### 11. Extra-hard cheese (`extraHard`)

**Why:** PANEL with 6 leaves where EVERY child edge has 3-6 long cards (Parmigiano: 6 steps) and the root edge has 5: worst case for card volume per leaf.

- Children: 6 direct (0 hubs, 6 example leaves, 0 products, 0 with their own children); descendants 6; leaves 6; depth 1
- Photos: 6/6 direct children
- Incoming edge to root: PRESS > BRINE 0.4–1.2% salt > RIPEN ≥3 months; root is PANEL
- Edges with cards inside: 6 (Parmigiano Reggiano: SKIM OFF CREAM > COOK > MOULD > BRINE > RIPEN ≥12 months; Grana Padano: COOL 8–20°C > COOK ≤70 min · ≤56°C > MOULD > BRINE > RIPEN ≥9 months · 15–22°C; Pecorino Romano: COOK 45–48°C > MOULD > BRINE > RIPEN ≥5 months; Sbrinz: COOK 54–57°C > PRESS ≥10 h > BRINE > RIPEN ≥19 months · 9–20°C · 60–75% humidity; Reggianito: COOK ≤51°C > BRINE > RIPEN ~6 months · 10–15°C · 82–85% humidity; Kefalotyri: RIPEN ≥3 months)
- Longest name: 19 chars, "Parmigiano Reggiano"

```
Extra-hard cheese  [PANEL]  {PRESS > BRINE 0.4–1.2% salt > RIPEN ≥3 months}
  Parmigiano Reggiano  [ex,photo]  {SKIM OFF CREAM > COOK > MOULD > BRINE > RIPEN ≥12 months}
  Grana Padano  [ex,photo]  {COOL 8–20°C > COOK ≤70 min · ≤56°C > MOULD > BRINE > RIPEN ≥9 months · 15–22°C}
  Pecorino Romano  [ex,photo]  {COOK 45–48°C > MOULD > BRINE > RIPEN ≥5 months}
  Sbrinz  [ex,photo]  {COOK 54–57°C > PRESS ≥10 h > BRINE > RIPEN ≥19 months · 9–20°C · 60–75% humidity}
  Reggianito  [ex,photo]  {COOK ≤51°C > BRINE > RIPEN ~6 months · 10–15°C · 82–85% humidity}
  Kefalotyri  [ex,photo]  {RIPEN ≥3 months}
```

### 12. Ice cream (`iceCream`)

**Why:** Mixed fan of 13: 12 examples + 1 non-example child (Milkshake) that has 3 leaves; 6 leaf edges with cards.

- Children: 13 direct (0 hubs, 12 example leaves, 1 products, 1 with their own children); descendants 16; leaves 15; depth 2
- Photos: 13/13 direct children; root itself has photo
- Incoming edge to root: FREEZE
- Edges with cards inside: 6 (Gelato: HEAT 85°C > FREEZE; Soft serve: AERATE > FREEZE; Frozen custard: FREEZE; Dondurma: HEAT > BEAT; Booza: POUND; Semifreddo: WHIP > FREEZE)
- Longest name: 16 chars, "Malted milkshake"

```
Ice cream  [photo]  {FREEZE}
  Milkshake  [photo]
    Malted milkshake  [ex]
    Jus papaye  [ex]
    Phaluda  [ex,photo]
  Gelato  [ex,photo]  {HEAT 85°C > FREEZE}
  Soft serve  [ex,photo]  {AERATE > FREEZE}
  Frozen custard  [ex,photo]  {FREEZE}
  Dondurma  [ex,photo]  {HEAT > BEAT}
  Booza  [ex,photo]  {POUND}
  Bastani  [ex,photo]
  Semifreddo  [ex,photo]  {WHIP > FREEZE}
  Dippin' Dots  [ex,photo]
  Ice cream sundae  [ex,photo]
  Ice milk  [ex,photo]
  Plombir  [ex,photo]
  Sorbetes  [ex,photo]
```

### 13. Chhena (`chhena`)

**Why:** Boundary: a "small" parent whose two non-leaf children are themselves groups (Paneer = PANEL with 7 leaves, Chhena sweets = 6 leaves) plus 5 leaf siblings; size 22, depth 2.

- Children: 8 direct (0 hubs, 5 example leaves, 3 products, 2 with their own children); descendants 21; leaves 19; depth 2
- Photos: 7/8 direct children; root itself has photo
- Incoming edge to root: plain
- Edges with cards inside: 10 (Paneer: PRESS 2–3 h; Kalari: CURDLE with sour whey > DRY 24 h–2 days; Rubing: CURDLE with a milk vine; Rasgulla: HEAT ~100°C; Sandesh: KNEAD > HEAT; Rasmalai: POACH > SOAK; Rushan: STRETCH into thin sheets > DRY; Bandel cheese: MOULD > ADD SALT; Adyghe cheese: PRESS > ADD SALT; Brousse du Rove: MOULD)
- Longest name: 15 chars, "Brousse du Rove"

```
Chhena  [photo]
  Paneer  [photo,PANEL]  {PRESS 2–3 h}
    Paneer  [ex,photo]
    Kalari  [ex,photo]  {CURDLE with sour whey > DRY 24 h–2 days}
    Dhaka paneer  [ex]
    Lassi paneer  [ex]
    Rubing  [ex,photo]  {CURDLE with a milk vine}
    Mechouna  [ex]
    Surti paneer  [ex,photo]
  Chhena sweets  [photo]
    Rasgulla  [ex,photo]  {HEAT ~100°C}
    Sandesh  [ex,photo]  {KNEAD > HEAT}
    Rasmalai  [ex,photo]  {POACH > SOAK}
    Kalakand  [ex,photo]
    Chhena poda  [ex,photo]
    Chum chum  [ex,photo]
  Rushan  [photo]  {STRETCH into thin sheets > DRY}
  Bandel cheese  [ex,photo]  {MOULD > ADD SALT}
  Adyghe cheese  [ex,photo]  {PRESS > ADD SALT}
  Brousse du Rove  [ex,photo]  {MOULD}
  Chhena  [ex,photo]
  Dahi Chhana  [ex]
```

### 14. Custard (`custard`)

**Why:** Three group children (Custard tart 5, Flan 7, Floating island 5) plus 5 direct leaves: many sibling groups with comparable sizes, size 29.

- Children: 11 direct (0 hubs, 8 example leaves, 3 products, 3 with their own children); descendants 28; leaves 25; depth 2
- Photos: 10/11 direct children; root itself has photo
- Incoming edge to root: COOK ~70–80°C
- Edges with cards inside: 0
- Longest name: 25 chars, "Pudim de leite condensado"

```
Custard  [photo]  {COOK ~70–80°C}
  Custard tart  [photo]
    Egg custard tart  [ex]
    Flan pâtissier  [ex,photo]
    Pastel de nata  [ex,photo]
    Melktert  [ex,photo]
    Tartaletas de leche  [ex]
  Flan  [photo]
    Crème caramel  [ex,photo]
    Leche flan  [ex,photo]
    Leche asada  [ex,photo]
    Pudim de leite condensado  [ex,photo]
    Quesillo canario  [ex]
    Cacciatello  [ex]
    Latte brûlé  [ex,photo]
  Floating island  [photo]
    Îles flottantes  [ex,photo]
    Madártej  [ex]
    Lapte de pasăre  [ex]
    Vtáčie mlieko  [ex,photo]
    Leche nevada  [ex]
  Pastry cream  [ex,photo]
  Crème brûlée  [ex,photo]
  Crema catalana  [ex,photo]
  Natillas  [ex,photo]
  Bonèt  [ex,photo]
  Bread and butter pudding  [ex,photo]
  Custard slice  [ex]
  Galaktoboureko  [ex,photo]
```

### 15. Sweetened condensed milk (`condensed`)

**Why:** Largest in the suite: 18 children, 4 of them subtrees, size 38, 33-char name; marks the upper edge of "small".

- Children: 18 direct (0 hubs, 14 example leaves, 4 products, 4 with their own children); descendants 37; leaves 33; depth 2
- Photos: 13/18 direct children; root itself has photo
- Incoming edge to root: ADD sugar · ~45%
- Edges with cards inside: 4 (Dulce de leche: PRESSURE-COOK 20–45 min > COOL ~2 h; Brigadeiro: COOK > ROLL > COAT; Milk caramel (and fudge): COOK ~120–130°C; Varenaya sgushchyonka: COOK 2.5–3 h · ~100°C)
- Longest name: 33 chars, "Cà phê sữa đá and cà phê sữa nóng"

```
Sweetened⏎condensed milk  [photo]  {ADD sugar · ~45%}
  Teh tarik  [photo]
    Teh tarik  [ex,photo]
    Teh C  [ex]
    Teh halia tarik  [ex]
    Teh madras  [ex]
  Dulce de leche  [photo]  {PRESSURE-COOK 20–45 min > COOL ~2 h}
    Cajeta  [ex,photo]
    Doce de leite  [ex,photo]
    Arequipe  [ex,photo]
    Manjar  [ex,photo]
    Confiture de lait  [ex,photo]
    Plantanillas  [ex]
  Brigadeiro  [photo]  {COOK > ROLL > COAT}
    Brigadeiro de colher  [ex]
    Dois amores  [ex]
  Milk caramel⏎(and fudge)  [photo]  {COOK ~120–130°C}
    Fudge  [ex,photo]
    Caramel au beurre salé  [ex,photo]
    Dulces abrillantados  [ex]
    Melcochas de natilla  [ex]
    Sucre à la crème  [ex,photo]
    Tuwon madara  [ex,photo]
    White Rabbit milk candy  [ex]
  Sgushchyonka  [ex,photo]
  Eagle Brand  [ex,photo]
  Milchmädchen  [ex]
  La Lechera  [ex]
  Donair sauce  [ex,photo]
  Mango float  [ex,photo]
  Papitas de leche  [ex,photo]
  Scottish tablet  [ex]
  Tinginys  [ex,photo]
  Varenaya sgushchyonka  [ex]  {COOK 2.5–3 h · ~100°C}
  Ko'i lechi  [ex]
  Suspiro a la limeña  [ex,photo]
  Cà phê sữa đá and cà phê sữa nóng  [ex,photo]
  Beijinho  [ex,photo]
```

### 16. Caseinate (`caseinate`)

**Why:** Subtrees whose children are NON-example products with their own cards (5 of 7 children have cards, 2 have leaf subtrees); long names with line breaks.

- Children: 7 direct (0 hubs, 3 example leaves, 4 products, 2 with their own children); descendants 11; leaves 9; depth 2
- Photos: 2/7 direct children
- Incoming edge to root: NEUTRALISE > DRY
- Edges with cards inside: 5 (Beer-label glue: ADD additives; Casein coating (paper, leather): ADD coating clay and precipitated calcium carbonate pigment > COAT; Casein for fining wine: ADD casein > SETTLE; CPP-ACP (Recaldent): DIGEST 2 h · 50°C > CLARIFY > ADD calcium > MICROFILTER; Tooth Mousse: ADD CPP-ACP)
- Longest name: 31 chars, "Casein coating⏎(paper, leather)"

```
Caseinate  {NEUTRALISE > DRY}
  Beer-label glue  [photo]  {ADD additives}
  Casein coating⏎(paper, leather)  {ADD coating clay and precipitated calcium carbonate pigment > COAT}
    Casein paper coating  [ex]
    Casein leather finish  [ex]
  Casein for⏎fining wine  {ADD casein > SETTLE}
  CPP-ACP⏎(Recaldent)  [photo]  {DIGEST 2 h · 50°C > CLARIFY > ADD calcium > MICROFILTER}
    Tooth Mousse  [ex,photo]  {ADD CPP-ACP}
    MI Paste  [ex]
  Sodium caseinate  [ex]
  Calcium caseinate  [ex]
  Potassium caseinate  [ex]
```

### 17. Malted milk (`maltedMilk`)

**Why:** Longest name in the data (48 chars, "Black and white yuenyeung and malted-milk drinks") as a leaf of a 4-fan; no cards.

- Children: 4 direct (0 hubs, 4 example leaves, 0 products, 0 with their own children); descendants 4; leaves 4; depth 1
- Photos: 3/4 direct children; root itself has photo
- Incoming edge to root: plain
- Edges with cards inside: 0
- Longest name: 48 chars, "Black and white yuenyeung and malted-milk drinks"

```
Malted milk  [photo]
  Horlicks  [ex,photo]
  Ovaltine  [ex,photo]
  Milo  [ex,photo]
  Black and white yuenyeung and malted-milk drinks  [ex]
```

### 18. Milk protein concentrate (`mpc`)

**Why:** RULER node: children are positioned on a scale (fat/protein %, @70/@80/@90) instead of being free; leaves have cards.

- Children: 3 direct (0 hubs, 0 example leaves, 3 products, 0 with their own children); descendants 3; leaves 3; depth 1
- Photos: 0/3 direct children
- Incoming edge to root: DIAFILTER > BOIL DOWN > DRY; root is RULER
- Edges with cards inside: 1 (Milk protein isolate (MPI): DIAFILTER)
- Longest name: 26 chars, "Milk protein isolate (MPI)"

```
Milk protein concentrate  [RULER %]  {DIAFILTER > BOIL DOWN > DRY}
  Milk protein isolate (MPI)  [@90]  {DIAFILTER}
  MPC70  [@70]
  MPC80  [@80]
```

### 19. Skimmed milk powder (`skimmedPowder`)

**Why:** RULER + branch-point child + mix: 8 children (3 on the ruler @1/@3.5/@7, a lab-media bunch hub, 2 non-ruler examples, 1 subtree with a 5-card edge). Size 12.

- Children: 8 direct (1 hubs, 2 example leaves, 5 products, 2 with their own children); descendants 11; leaves 9; depth 2
- Photos: 1/8 direct children; root itself has photo
- Incoming edge to root: HEAT > BOIL DOWN > DRY; root is RULER
- Edges with cards inside: 8 (Calf milk replacer: ADD whey powders, fat with lecithin, vitamins, minerals and amino acids; High-heat skim milk powder: HEAT 30 min · 88°C; Low-heat skim milk powder: HEAT 2 min · ≤70°C; Medium-heat skim milk powder: HEAT 20 min · 70–78°C; Recombined milk: HYDRATE ~20 min · 40–50°C > MELT 2–3 h · 80°C > ADD melted milk fat · 55–60°C > HOMOGENISE > ; Blotto (blocking buffer): ADD nonfat dry milk · 5%; Litmus milk (test medium): ADD skim milk powder and litmus > HEAT 5 min · 120°C; Instant skim milk powder: CLUMP)
- Longest name: 28 chars, "Medium-heat skim milk powder"

```
Skimmed milk powder  [photo,RULER ]  {HEAT > BOIL DOWN > DRY}
  Calf milk replacer  [photo]  {ADD whey powders, fat with lecithin, vitamins, minerals and amino acids}
  High-heat skim milk powder  [@1]  {HEAT 30 min · 88°C}
  Low-heat skim milk powder  [@7]  {HEAT 2 min · ≤70°C}
  Medium-heat skim milk powder  [@3.5]  {HEAT 20 min · 70–78°C}
  Recombined milk  {HYDRATE ~20 min · 40–50°C > MELT 2–3 h · 80°C > ADD melted milk fat · 55–60°C > HOMOGENISE > HEAT 15 s · ≥72°C}
    Processed milk  [ex]
  (branch point)  [HUB:bunch(lab media)]
    Blotto⏎(blocking buffer)  [photo]  {ADD nonfat dry milk · 5%}
    Litmus milk⏎(test medium)  {ADD skim milk powder and litmus > HEAT 5 min · 120°C}
  Instant skim milk powder  [ex]  {CLUMP}
  Film-set cocaine  [ex]
```

### 20. branch point split:cream (`split:cream:staka,stakovoutiro`)

**Why:** SPLIT hub (one process, two outputs): the shared card (ADD flour and salt > COOK) belongs to the split edge, both leaves are plain non-example products.

- Children: 2 direct (0 hubs, 0 example leaves, 2 products, 0 with their own children); descendants 2; leaves 2; depth 1
- Photos: 1/2 direct children
- Incoming edge to root: ADD flour and salt > COOK
- Edges with cards inside: 0
- Longest name: 12 chars, "Stakovoutiro"

```
(branch point)  [HUB:split]  {ADD flour and salt > COOK}
  Staka  [photo]
  Stakovoutiro
```

### 21. branch point split:skimmed (`split:skimmed:rennetCasein,caseinWhey`)

**Why:** SPLIT hub with a 3-card edge, one child is a GHOST link node (Sweet whey -> sweetWhey) that shares a node elsewhere, other child has a 3-leaf subtree.

- Children: 2 direct (0 hubs, 0 example leaves, 2 products, 1 with their own children); descendants 6; leaves 4; depth 3
- Photos: 1/2 direct children
- Incoming edge to root: CURDLE with rennet > COOK 45°C > SPIN OFF WHEY
- Edges with cards inside: 1 (Galalith: HEAT > PRESS > HARDEN ≤12 months)
- Longest name: 13 chars, "Rennet casein"

```
(branch point)  [HUB:split]  {CURDLE with rennet > COOK 45°C > SPIN OFF WHEY}
  Rennet casein
    Galalith  [photo]  {HEAT > PRESS > HARDEN ≤12 months}
      Erinoid  [ex]
      Lactoid  [ex]
      Aladdinite  [ex]
  Sweet whey  [photo,ghost->sweetWhey]
```

### 22. branch point bunch:homogenised (`bunch:homogenised:0:group:long-life milks`)

**Why:** Group (bunch) hub with 3 products: label-less branch point whose children each have their own card (HEAT x3), one has a leaf.

- Children: 3 direct (0 hubs, 0 example leaves, 3 products, 1 with their own children); descendants 4; leaves 3; depth 2
- Photos: 3/3 direct children
- Incoming edge to root: plain
- Edges with cards inside: 3 (UHT milk: HEAT 4–6 s · 140–140°C; ESL milk: HEAT 1–4 s · 120–140°C; Sterilised milk: HEAT 3–40 min · 110–130°C)
- Longest name: 15 chars, "Sterilised milk"

```
(branch point)  [HUB:bunch(long-life milks)]
  UHT milk  [photo]  {HEAT 4–6 s · 140–140°C}
  ESL milk  [photo]  {HEAT 1–4 s · 120–140°C}
  Sterilised milk  [photo]  {HEAT 3–40 min · 110–130°C}
    Bear Brand  [ex]
```

### 23. Lactose (`lactose`)

**Why:** Boundary: two bunch hubs (derivatives, pharma grades) each with 2-5 children that each have a card; depth 3, size 22; hub-of-hubs test.

- Children: 2 direct (2 hubs, 0 example leaves, 0 products, 2 with their own children); descendants 21; leaves 13; depth 3
- Photos: 0/2 direct children; root itself has photo
- Incoming edge to root: DRY
- Edges with cards inside: 9 (GOS: JOIN WITH ENZYME; Lactitol: HYDROGENATE; Lactobionic acid: OXIDISE; Tagatose: BREAK DOWN > REARRANGE > SEPARATE; Lactulose: REARRANGE 50–130°C > PURIFY; Duphalac: ADJUST; Kristalose: CRYSTALLISE; Inhalation lactose (inhaler carrier): SIEVE OR MILL; Tablet lactose (excipient): MILL > ADD water > DRY)
- Longest name: 43 chars, "Potassium lactobionate (organ preservation)"

```
Lactose  [photo]  {DRY}
  (branch point)  [HUB:bunch(derivatives)]
    GOS  {JOIN WITH ENZYME}
      Vivinal GOS  [ex]
    Lactitol  {HYDROGENATE}
      Importal  [ex]
      Pizensy  [ex]
    Lactobionic acid  {OXIDISE}
      Calcium lactobionate  [ex]
      Potassium lactobionate (organ preservation)  [ex]
    Tagatose  {BREAK DOWN > REARRANGE > SEPARATE}
      Nutrilatose  [ex]
      Tagatesse  [ex]
    Lactulose  [photo]  {REARRANGE 50–130°C > PURIFY}
      Duphalac  [ex,photo]  {ADJUST}
      Kristalose  [ex]  {CRYSTALLISE}
  (branch point)  [HUB:bunch(pharma grades)]
    Inhalation lactose⏎(inhaler carrier)  [photo]  {SIEVE OR MILL}
    Tablet lactose⏎(excipient)  {MILL > ADD water > DRY}
      FlowLac 100 (spray-dried)  [ex]
      Tablettose 80 (agglomerated)  [ex]
      DuraLac H (anhydrous)  [ex]
```

### 24. Fermented camel milk (`choormog`)

**Why:** Fan of 8 where 6 children have cards, one leaf has no photo, label with line break ("Fermented\ncamel milk"); mix of example and non-example children.

- Children: 8 direct (0 hubs, 7 example leaves, 1 products, 0 with their own children); descendants 8; leaves 8; depth 1
- Photos: 1/8 direct children; root itself has photo
- Incoming edge to root: HEAT 63–90°C > FERMENT 24 h–2 days
- Edges with cards inside: 6 (Agaran: SKIM OFF FAT by gravity; Shubat: FERMENT 24 h–2 days > RIPEN 10–12 h; Gariss: FERMENT ≤4 days; Suusac: FERMENT 2–4 days; Dhanaan: FERMENT 12–24 h · 25–35°C; Ititu: FERMENT 15–30 days · 27–30°C)
- Longest name: 20 chars, "Fermented⏎camel milk"

```
Fermented⏎camel milk  [photo]  {HEAT 63–90°C > FERMENT 24 h–2 days}
  Agaran  {SKIM OFF FAT by gravity}
  Choormog  [ex]
  Shubat  [ex,photo]  {FERMENT 24 h–2 days > RIPEN 10–12 h}
  Chal  [ex]
  Gariss  [ex]  {FERMENT ≤4 days}
  Suusac  [ex]  {FERMENT 2–4 days}
  Dhanaan  [ex]  {FERMENT 12–24 h · 25–35°C}
  Ititu  [ex]  {FERMENT 15–30 days · 27–30°C}
```
