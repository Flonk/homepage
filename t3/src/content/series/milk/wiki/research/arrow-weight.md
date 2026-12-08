# Arrow weight alternatives (milk graph)

The throwaway script and its raw output (top-20, gain/lose and milk-child lists for ~23 variants) were not kept.

## Data facts that matter
- Root id is `raw` (label "milk"). 1141 nodes, 1139 links. 847 nodes are `example: true` (74%), mostly the near-variant cheeses. Examples sit in panels with arrow width 0, but they DO count in `lineWeight` today.
- Only `fame` (95 nodes, rank 1..) and `standing` (232: famous/pick/outlier) exist as importance fields. They feed `ownScale` (pill SIZE), not arrow width. There are no volumes.
- The "milk children" are mostly pass-through trunks (Homogenised, Pasteurised, Rennet curd, Raw cream, Skimmed raw, Sweet whey) and 20 tiny ones. Median milk child = 1-2 products.
- Rennet curd: 228 products, of which 205 are examples. It has only 23 non-example products and 22 distinct step-signatures. Homogenised: 430 / 80 / 58. So cheese is the most inflated subtree by 10x, but today it is "only" 18% of milk-child width because of the 0.75 exponent. The big pain is relative: Rennet curd (90.6) outweighs Raw cream (74), Yoghurt (31) and Butter (29), which have far more distinct products or steps.
- Simplifications: I ignored the generated branch-point hubs and `link` nodes (8). Single parent per node.

## Measures
Widths below are "calibrated": each measure is scaled by one constant so that the SUM of the 26 milk-child widths equals today's. Absolute levels therefore compare fairly; real use needs STRAND/ARROW_LEAST retuned (small nodes rise above the 2.7 floor under most of these). Columns: heaviest milk child / median milk child (current = 54x).

| # | Measure | h/m ratio | Rennet curd width | Notes |
|---|---|---|---|---|
| 0 | current: count^0.75 | 54.0 | 90.6 | baseline |
| 1 | leaves only ^0.75 | 54.4 | 95.7 | no change; leaves ARE the examples |
| 2 | non-example products ^0.75 | 26.7 | 43.8 | drops 847 examples; 293 nodes keep any width |
| 3 | distinct (parent, step-signature) ^0.75 | 12.5 | 44.0 | process-based; only 555/1141 nodes have `how` |
| 4 | distinct (group, niche) ^0.75 | 7.6 | 20.8 | too coarse: only ~15 values; ties everywhere |
| 5 | branch (non-leaf) count ^0.75 | 23.4 | 64.7 | cheese families still big (many family nodes) |
| 6 | depth-discounted 0.5^d | 16.1 | 105.3 | WRONG direction: shallow wide cheese tree wins; Homogenised shrinks 0.53x |
| 7 | fame/standing-weighted (examples 0.25) | 39.4 | 74.6 | still dominated by count |
| 8 | **variants at 10%** ^0.75 | 32.7 | 58.3 | non-examples 1, examples 0.1 |
| 9 | sqrt(count) | 14.7 | 71.6 | compresses all equally; cheese stays #2 |
| 10 | log2(1+count) | 13.0 | 69.8 | flattens too much; Cheddared 30 = Butter 43 |
| 11 | **variants at 10%, ^0.6** | 16.3 | 55.7 | recommended |
| 12 | variants at 10%, sqrt | 10.2 | 52.0 | |
| 13 | non-examples ^0.6 | 13.9 | 44.5 | |
| 14 | distinct steps sqrt | 5.4 | 39.3 | flattest continuous; every node above floor |
| 15 | tiered (4 widths) on non-examples | 5.0 | 32.8 | 7 trunks tie at one width |

### Top-20 / gain-lose highlights
- Current top-20: Homogenised 146, Pasteurised 145, Rennet curd 91, Fresh whole 82, Raw cream 74, Cream 74, Skimmed raw 69, Skimmed 68, Sweet whey 43, Acid curd 37, Soured 36, Yoghurt 31, Quark 30, Butter 29, Condensed 24, Custard 19, Whey permeate 18, Acid casein 17, Fermented buttermilk 17, Cheddared 16.
- #11 (recommended) top-20: Homogenised 100, Pasteurised 98, Raw cream 81, Cream 80, Skimmed raw 77, Skimmed 74, Fresh whole 58, Rennet curd 56, Sweet whey 52, Acid curd 39, Butter 34, Soured 31, Quark 30, Yoghurt 29, Whey permeate 28, Cultured cream 27, Acid casein 25, Lactose 22, Skimmed milk powder 21, Condensed 21. Cheese drops from #3 to #8; the dairy-processing backbone (cream, whey, butter, powders) rises.
- #11 vs current (nodes with count >= 8): losers Rennet curd 0.63x, Pasteurised 0.70x, Homogenised 0.71x, Fresh whole 0.72x, Alpine 0.76x, Washed-rind 0.79x, Semi-hard 0.86x, Cheddared 0.87x. Gainers Skimmed milk powder 2.28x, Acid whey 2.05x, WPC 2.05x, Cultured cream 1.83x, Colostrum 1.72x, Caseinate 1.70x, Whey permeate 1.59x, Lactose 1.55x. (Calibration inflates small nodes; compare relative order, not absolutes.)
- #2/#3 (non-examples, steps) go further: Alpine cheese 0.28-0.49x, Washed-rind 0.31x, Semi-hard 0.36x, Rennet curd 0.5x; Milk protein concentrate, Semi-skimmed, AMF gain 2.5-2.8x. They also zero the width of anything whose subtree is only examples (Heumilch etc.), leaving only the floor.
- #6 depth-discount makes Rennet curd the heaviest milk child (105) and flattens Homogenised/Raw cream, which is the opposite of the goal.

## Readability notes
- Goal: a branch reads "big" but none swallows the page. Today's heaviest:median is 54x, but the median is the floor (2.7), so the problem is really that 4 trunks are 20-50x the floor while 20 others are floor-width. Target roughly 12-20x for heaviest:median and heaviest:floor around 35x.
- Compressing count (sqrt/log) fixes dominance uniformly but does NOT fix the inversion that cheese out-weighs Cream/Whey/Butter, because cheese is bigger in every count-like measure. The inflation is specific (examples), so correct it at the source: discount variants.
- Hard exclusion (#2) makes nodes disappear into the floor; a 10% weight keeps a big family visibly bigger than a small one (Alpine > Cheddared) without letting 200 variants beat 20 real products.
- Tiers give the most even page but lose "this one is a bit bigger" information and create visible cliffs at tier thresholds; they fit width ladders poorly with the hub-sums-children rule.
- Step-signature counting (#3) is the most principled "distinct things made" measure but depends on `how` data present for only 49% of nodes; missing data silently undercounts, so it is the runner-up not the pick.
- Fame/standing is already spent on pill size; reusing it for width double-counts it (#7 barely changes the picture).

## Visualisation guidance
- Cleveland & McGill (1984/1986): perceptual accuracy ranks position > length > angle/slope > area > colour; Heer & Bostock's crowdsourced replication agrees. Line width is a length judgment across a stroke, so reasonably accurate, but ratios beyond ~10-20x are hard to read at all, supporting a compressed ceiling. (Searched: https://faculty.cs.niu.edu/~dakoop/cs627-2020fa/lectures/lecture10.pdf, https://info3312.infosci.cornell.edu/ae/graphical-perception-A.html.)
- From memory, not verified by search: Sankey convention is strictly proportional width, which is why distorted widths need a legend note; Bertin treats size as an ordered/quantitative-ish variable best limited to a handful of distinguishable steps; Stevens' power law (perceived area exponent about 0.7) is the usual justification for sub-linear scaling. Our ^0.6-0.75 is in that range; since width is 1-D, 0.75 is arguably already the "perceptually linear" choice, so go lower only to buy dominance control.
- Note the diagram is explicitly NOT proportional (hubs sum widths, floor exists), so the legend should say "width = how much is made from here", not volume.

## Recommendation
Use measure #11: weight(n) = (number of non-example products in n's subtree incl. n) + 0.1 x (number of example nodes), width = max(ARROW_LEAST, STRAND x weight^0.6), with STRAND raised about 2.5x (k about 3.9 in my calibration, to keep the milk trunk widths about as wide as now) or equivalently cap the trunk. Effects: heaviest:median 54x to 16x, Rennet curd 91 to 56 (rank 3 to 8), Raw cream/Cream/Skimmed now above cheese, family cheeses 0.76-0.87x, whey/powder/protein branches gain ~1.5-2.3x. Implementation: in `weighLine`, replace `(n.hub ? 0 : 1)` with `(n.hub ? 0 : n.example ? 0.1 : 1)`, change ARROW_GROWTH to 0.6, retune STRAND/ARROW_LEAST by eye.

Runner-up: distinct step-signatures per subtree, sqrt (#14: count distinct (parent, how.holds titles+said) among non-examples, examples ignored; heaviest:median 5.4x, Rennet curd 39). Choose it if the owner wants the "how many different ways of making" semantics and is willing to fill missing `how` data; its flat shape also lets you drop to 3-4 tiers later. If a one-line change with the least surprise is preferred, #8 (same as #11 with exponent 0.75) is the gentler step (ratio 33x).
