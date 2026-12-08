# Milk series wiki

Working notes for the milk series: research, design decisions and dead ends. Not published; Astro only collects `milk/*.md(x)` and numbered chapter folders.

## Open tasks

See [todo](todo.md).

## Research

- [Cheese classification](research/cheese-classification.md): what cheese data we have (2,343 records, 291 drawn), classification schemes, and a recommended radial make-tree subdiagram for cheese.
- [Cheese make families](research/cheese-make-families.md): the data after the re-split: families straight under rennet curd (make groups removed), the new make and regional families (mountain, pecorino, caciotta, smoked …) with counts, the `cooked` field, inferred `setting`, `also` cleanup, and the stale reconcile arrows.
- [Subtree packing](research/subtree-packing.md): first-principles redesign of small fan-outs; recommends a comb spine with tick edges for "made from" and trays for "kind of" groups.
- [Arrow weight](research/arrow-weight.md): 15 measures for arrow width compared on our data; recommends non-example products + 0.1 × examples, width ∝ weight^0.6.
- [Test subtrees](research/test-subtrees.md) (+ [JSON](research/test-subtrees.json)): 24 real subtrees covering every packing case, plus the fan-out histogram (2–10 children is ~70% of parents).
- [Global packing](research/global-packing.md): how to pack a few hundred blocks into a disc around milk; recommends a "pinwheel fishbone" (4 trunks, perpendicular branches, channels reserved before packing), est. 45–60% coverage.
- [Comb prototype](research/comb-prototype.md): standalone comb-with-trays block layout run on the 24 test subtrees; zero overlaps/crossings, sheet in scratchpad comb/.
- [Fishbone prototype](research/fishbone-prototype.md): pinwheel fishbone on the real tree with box blocks; 0.445 coverage (vs 0.143), centroid 0.044R, 0 overlaps/crossings; balance limited by the cheese block.
- [Fox families](research/fox-families.md): our 34 cheese families and 285 cheeses mapped to the 13 Fox & McSweeney groups by a Haiku fleet; about 70% align, regional and fresh rennet families sit outside Fox, plus 8 clear moves and 3 decisions.
- [Polar treemap attempt](research/polar-treemap-attempt.md): the area-partitioned disc design for the whole graph, and why it fell short.

## Decisions

- [Cheese subdiagram](decisions/cheese-subdiagram.md): make tree (coagulation → make group → family → cheese) in its own disc; data re-split of the hardness families.

## Measuring the graph layout

Ink coverage of the smallest milk-centred circle, 16 angular bins, centroid offset and overlap counts. Baseline for the quarter-disc layout (`arrange.ts`, commit 9ed2745d): coverage 0.143, bin max deviation 0.315, centroid 0.274R, 0 overlaps, ~920 ms.
