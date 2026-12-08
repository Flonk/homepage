# Target design: squarified polar treemap carrying the tree (milk at centre)

Radial tidy trees map depth→radius, crowding inner rings and leaving the rim/corners hollow. Instead partition the DISC BY AREA.

1. Weights. Own weight of a node = pill + its step label / card chain + allowance for its incoming arrow. Sibling leaves collapse into one LEAF BLOCK (upright multi-column list; most nodes are leaves, they don't get own regions). Each block has 3-4 aspect variants (1..4 columns). W(v) = subtree total. Disc radius from target density rho≈0.55: R = sqrt(W_total/(pi*rho)) + r_milk.

2. Space partition. Each internal node gets an annular sector {r0,r1,θ0,θ1}; root gets the full annulus around milk. A node splits its sector into: inner strip (parent-facing edge) holding its own pill; a spine corridor along the bisector as wide as the summed outgoing arrows; children's regions either side of the spine, in sibling order, area ∝ W. Squarified polar split: each cut angular or radial, whichever keeps arc-length : radial-depth closest to 1:1. Min sizes: a region must fit its pill / smallest block variant; borrow from neighbouring sibling if not.

3. Placement. Pills centred in their region's inner strip, axis-aligned. Leaf blocks take the variant with the largest inscribed axis-aligned rectangle in the annular sector. Nothing rotates: all text horizontal.

4. Routing. Parent's arrow leaves its pill down its spine as one bundle; each child peels off where its region's inner edge meets the spine, one rounded bend, inner children first. Bundle narrows as children leave. Leaves in a block get short comb ticks off a block-local bus. No crossings by construction: regions disjoint and nested, every arrow stays in its parent's region. Only spine/peel segments may be diagonal; they carry no text.

5. Fit loop. After placement, measure real block areas, reset W, re-partition (2-3 iterations). Binary-search R downward until a min-size constraint fails, then compact: slide blocks/pills radially inward until touching.

6. Huge subtrees (rennet-curd cheeses, hundreds of nodes): no special case, larger sector, recurse deeper; split an oversized leaf block into two on the same bus.

## Acceptance metrics
- Coverage: union of all boxes + arrow outlines (dilated by half target gap) / area of smallest milk-centred circle containing everything. Target >= 0.60.
- Circularity: occupied fraction in each of 16 angular bins within ±25% of mean; occupied centroid < 0.05R from milk.
- Validity: zero box/box overlaps; zero arrow-outline crossings between different arrows outside a shared bundle; text unrotated.
- Readability: bend radius >= 1x arrow width; route detour (length/straight) <= 1.6 at p95; leaf-block aspect within 1:4..4:1; no font scaling.
- Speed: layout < 300ms (current pipeline ~950ms total; don't make it much worse).

## Outcome (2026-12-03)

Implemented as `components/graph/layout/polar.ts`, `polarBlock.ts`, `polarGeom.ts` by an agent and stopped after ~40 minutes of slow progress. Scored ink coverage 0.127 vs 0.143 for the quarter-disc `arrange.ts` layout (16-bin max deviation 0.261, centroid 0.148R off milk, 0 overlaps). Rectangular, horizontally labelled blocks fit wedges badly. Earlier rejected idea: 45° diagonal trunks per quadrant (an X shape; big blocks can't hug a diagonal).
