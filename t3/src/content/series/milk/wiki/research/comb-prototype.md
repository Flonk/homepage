# Comb prototype: block layout results

Prototype of the "comb spine with inline trays" design from subtree-packing.md.
Pure TypeScript, no repo edits. Files in /tmp/claude-1000/s/133563382513/scratchpad/comb:

- comb.ts (the layout module: `layout(tree)`, `variants`, `check`, `flip`, `score`)
- run.ts (loads test-subtrees.json, checks, draws the sheet; run with `npx -y tsx run.ts`)
- contact-sheet.png (/tmp/claude-1000/s/133563382513/scratchpad/comb/contact-sheet.png, 2600x5211; also sheet-1..3.png as readable pages)

## What it does

Per subtree it generates every variant: comb (3 child-variant policies x ragged/uniform tick length), bracket, row (2-3 leaf children), tray with 1-4 columns (children all examples without steps, or a panel), each also mirrored. Each is {w, h, entry port, boxes (pill, ghost, label, dot, card, tray frame, chip, ruler), edges (spine segments and ticks as polylines with widths), stubs} plus a score. Variants are deduplicated by geometry and sorted by score. Nested sub-blocks keep a small Pareto menu (w, h) of their own.

Checks (zero violations across every variant of every subtree, including promoted blocks, mirrored ones too): no box overlap (chips inside their tray excepted), no edge passing through a box interior, no edge-edge crossing or collinear overlap (T joints and end-to-end spine segments are fine).

## What worked

- One spine, straight square-jointed ticks, process card sitting on the tick: no wiggles, no loops, no bus past siblings (spine ends at the last tick).
- Leaves first, trays, inline sub-blocks, promoted stubs last; card rows last inside each group. The long Khoa bus is gone.
- Tray for Khoa sweets (kind-of, no edges); k columns chosen per policy. Khoa best is comb-br: comb column with the sweets tray in 2 columns (mockup A), 440x341, versus the ugly original at roughly 11 rows x 2.5 pill widths plus bus.
- Spine taper (2.2 to 9.8 px by sqrt of downstream count) reads well; heavy near the root, thin at the end.
- Hub with a group name becomes an italic label row with its own indented sub-spine; hub without a name becomes a dot on the spine (split hubs), first child on the dot row.
- Whole-block tray variant (root as tray header) wins for card-free leaf fans: milkPudding, milkCoffee, ayran, maltedMilk, kulfi.
- Uniform-tick mode (all ticks as long as widest card) wins when about half the rows have cards (dahi, bryndza, choormog).

## Spec deviations and judgement calls

- Names wrap at 26 chars (and at explicit line breaks); pill height grows 16 px per extra line. Spec only had one-line pills.
- Cards: one card per edge with every step on its own line (width 6.2 px/char at 10 px, wrapped at 20 chars), so a 6-step edge makes a tall card and the row grows. Spec's "stack above the pill" alternative is not implemented.
- Double comb (comb-2) not built (not on the requested list); the 18-leaf fans in condensed would profit from it.
- Trays: only where all children are examples without steps. Chhena sweets (3 of 6 examples carry steps) is therefore a comb, and being 7 nodes it is promoted. A root whose children are all examples (kulfi, ayran) may become a tray as a whole, which blurs made-from vs kind-of (flagged in the spec as acceptable overview variant).
- Panels: rigid 4-column tray, chips show "n steps" and "+n" for hidden descendants; edges/cards of panel children are not drawn. Rulers: rigid 340x60 box, placed-by-value children are not individually drawn; the other children are normal.
- Hub root of the tray test: bunch with name becomes a tray only inside combs.
- Promotion: non-tray child subtree with more than 6 nodes becomes a stub (red dot, 18 px) and its own block (drawn to the right in the sheet, dashed link). Inter-block gap in a comb is 0.8h = 22.4 px vs 8.4 px row gap (2.67x). The sheet's gap between promoted blocks is larger and not meaningful.
- No rounded corner where the spine leaves the parent (square throughout); no arrowheads.
- Hoisting a card shared by all children is not implemented (no test case needed it).
- Score = 1/fill + 1.4|ln(aspect/1.3)| + 0.01 spineLen/h + 0.3 misaligned rows + 0.5 for row. Raising the aspect weight from 0.6 to 1.4 stopped the 1500-px-tall condensed column but made wide trays win, so condensed is now 1115x1085 at 81% waste. A global packer should set slot aspect per block; waste is high mainly because nested tray columns sit in one comb column next to short pills.

## Known weaknesses

- Large mixed blocks (condensed, custard, iceCream, dahi) still waste 65 to 80 percent: long single comb columns of leaves leave a wide empty band between spine and the short pills (uniform-tick mode makes this worse). A double comb or tray-ish leaf grid is the obvious next step.
- A tall card (many steps) forces a tall row; lactose pharma, skimmedPowder Recombined show it.
- tonedMilk/wheyCream chains are wide and short (aspect 4.6) because cards sit on ticks.
- Text widths are estimates; rendering uses 13 px DejaVu, boxes fit with slack.

## Per-subtree best variant (slot aspect 1.3; lower score is better)

| subtree | nodes | variants | best | w×h | score | waste | aspect | spine |
|---|---|---|---|---|---|---|---|---|
| kulfi | 3 | 10 | tray1 | 256×114 | 2.55 | 44% | 2.24 | 0 |
| tonedMilk | 2 | 4 | comb-nr | 462×100 | 3.95 | 53% | 4.60 | 34 |
| wheyCream | 3 | 4 | comb-nr | 508×105 | 4.76 | 65% | 4.80 | 44 |
| ayran | 6 | 10 | tray1 | 271×223 | 2.69 | 61% | 1.22 | 0 |
| bryndza | 6 | 8 | comb-nu | 384×232 | 3.24 | 64% | 1.66 | 173 |
| khoa | 12 | 24 | comb-br | 440×341 | 3.12 | 63% | 1.29 | 145 |
| milkPudding | 11 | 12 | tray2 | 356×218 | 1.73 | 29% | 1.63 | 0 |
| dahi | 11 | 8 | comb-nu | 512×459 | 3.93 | 71% | 1.11 | 405 |
| milkCoffee | 14 | 12 | tray2 | 356×291 | 1.60 | 34% | 1.22 | 0 |
| alpine | 21 | 2 | tray4 | 908×300 | 3.06 | 46% | 3.02 | 0 |
| extraHard | 7 | 2 | tray3 | 704×149 | 3.41 | 37% | 4.72 | 0 |
| iceCream | 17 | 16 | comb-nu | 341×672 | 4.51 | 66% | 0.51 | 513 |
| chhena | 22 | 8 | comb-nu | 680×486 | 4.15 | 74% | 1.40 | 335 |
| custard | 29 | 8 | comb-sr | 887×714 | 4.04 | 73% | 1.24 | 590 |
| condensed | 38 | 16 | comb-su | 1115×1085 | 6.06 | 81% | 1.03 | 1013 |
| caseinate | 12 | 8 | bracket-nu | 591×462 | 3.91 | 70% | 1.28 | 480 |
| maltedMilk | 5 | 10 | tray1 | 224×198 | 1.55 | 26% | 1.13 | 0 |
| mpc | 4 | 4 | comb-nr | 447×108 | 3.27 | 38% | 4.13 | 38 |
| skimmedPowder | 12 | 8 | comb-nu | 580×525 | 3.69 | 66% | 1.11 | 540 |
| split:cream:staka,stakovoutiro | 3 | 2 | comb-nr | 265×69 | 3.26 | 42% | 3.83 | 36 |
| split:skimmed:rennetCasein,caseinWhey | 7 | 4 | comb-nr | 410×242 | 3.57 | 68% | 1.69 | 70 |
| bunch:homogenised:0:group:long-life milks | 5 | 8 | comb-nu | 303×188 | 2.47 | 52% | 1.61 | 142 |
| lactose | 22 | 8 | comb-nr | 431×329 | 3.31 | 64% | 1.31 | 393 |
| choormog | 9 | 8 | comb-nu | 410×375 | 3.39 | 67% | 1.09 | 312 |

Khoa, all 12 unique variants (each also mirrored; name = family-policy+tickmode, n/s/b = narrowest/shortest/balanced tray choice, r/u = ragged/uniform ticks): comb-br 440x341 (best, s=3.12), comb-bu 507x341, bracket-br 528x305, bracket-bu 595x305, comb-nr 309x450 (tray 1 column), bracket-nr 397x414, comb-nu 376x450, bracket-nu 464x414, comb-sr 703x268 (tray 4 columns), comb-su 771x268, bracket-sr 791x232, bracket-su 859x232. Scores 3.12 to 4.83, waste 63 to 73 percent. Shown in the top bands of the contact sheet.
