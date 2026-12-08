# Pinwheel fishbone prototype (global packing)

This is a standalone prototype of the rank-1 design in `global-packing.md` §2, built on the real tree.
Code and output are in `/tmp/claude-1000/s/133563382513/scratchpad/fishbone/`:
- `blocks.ts`: tree, weights and block estimates
- `layout.ts`: quadrant fill, lanes and compaction
- `main.ts`: units, cut search and output
- `measure.ts`: metrics and SVG output

Run it with `npx -y tsx main.ts split=8 tag=split8`. Options: `split=N` sets the unit limit to A_tot/N, `bulge`, `spread`, `S=a,b,c`, env `LANES=top|nested`, env `WIDEN=0|1`.

Pictures:
- best coverage: `/tmp/claude-1000/s/133563382513/scratchpad/fishbone/split8.png`
- best balance: `/tmp/claude-1000/s/133563382513/scratchpad/fishbone/fishbone.png`

The pictures use bboxes only: no pills and no real text.

## Input model
- **Tree:** `buildProductTree` is imported read-only from `layout/tree.ts`. The import worked. The tree has 1194 nodes including branch points.
- **Weight:** non-example products + 0.1 × examples (hubs count 0). Lane width is `max(2, STRAND·w^0.6)`. STRAND = 2.29, so the milk-children lanes sum to 150px.
- **Blocks:** a subtree is a block if it has ≤ 15 non-example nodes, or ≤ 1.5% of the total row area, and holds no cheese. That gives 121 blocks.
  - Each block is a comb: rows 36px apart, indent 20, pill = 7.5px/char + 28, +40 with a photo, process card 70.
  - Each node's examples become a 300px-wide panel with 30px lines.
  - Variants: 1–3 columns, split by row height.
- **Station blocks:** a node that is too big becomes a station. Its own pill and panel are kept as a small block placed in DFS order before its children.
- **Cheese:** rennetCurd, lacticCheese and plantCheese become ONE square block of 1772² (the area of an r=1000 disc). It sits at the DFS position of the first cheese node. `processed` hangs under rennetCurd, so it is inside the block. sweetWhey (rennetCurd's split sibling) stays separate.

## Pipeline as built
1. **Units.** Start from milk's children. Expand any unit larger than A_tot/split into its station block plus its children, keeping DFS order.
2. **Cut search.** For each rotation of the cyclic unit order, binary-search the smallest R at which a greedy longest-prefix fill puts all units into 4 consecutive quadrant runs. That greedy is exact min-max for a fixed rotation. Pick the rotation with the lowest `maxR + 0.3·(maxR − minR)`. Per-quadrant results are memoised by (start, length, parity).
   - An exhaustive 3-cut search (O(u⁴)) worked for 26 units, but took ~60s and was not better.
3. **Quadrant fill.** Everything happens in local coordinates: the spoke runs along +x, columns stand on it, and the quadrant is rotated 0/90/180/270° (the pinwheel).
   - Blocks are never rotated. Odd quadrants swap w and h, so the NW and SE quadrants become rows.
   - Each column is a fishbone with the rib in the middle. The next block goes on the shorter side and takes the lowest variant that fits under the chord `sqrt(R² − x_far²)`, where `x_far` = outer edge − 0.5·min(column width, 400) (bulge).
   - A column's side width starts at max(S, the first block's narrowest variant). It may widen while every side stays under the chord (`WIDEN`).
   - S is chosen per quadrant from the 50/75/90% quantiles of the block widths.
4. **R.** 22-step binary search per quadrant, 200..12000.
5. **Lanes.**
   - The spoke width at column k is the lanes of all blocks not yet placed. That set is exact because the order is a fixed sequence, so no reflow is needed.
   - A rib's width at each port is the lanes of the blocks above that port.
   - A stub per block runs from the rib to the block edge (length = gutter 16).
   - All trunks are rects; there are no rounded corners.
6. **Compaction.** Each finished column slides toward milk along the spoke as far as the earlier columns' blocks, ribs, stubs and spokes allow (+G). Columns interleave into the ragged edges of their neighbours.

## Metrics
Coverage = ink cells (4px raster) inside the smallest milk-centred circle that holds all ink. The circle is R = max corner distance; milk is a 160² box.

| run | cov (all) | cov (blocks) | cov @R99 | bins max/min | bins CV | centroid/R | overlaps | trunk∩block | crossings | search / layout |
|---|---|---|---|---|---|---|---|---|---|---|
| baseline (current diagram) | 0.143 | | | | | 0.274 | | | | |
| v1: fixed side width, exhaustive cuts, nested Sankey lanes | 0.356 | 0.337 | 0.43 | 11.8 | 0.55 | 0.106 | 0 | 19 | 0 | 14s |
| v2: + greedy min-max cuts, bulge cap | 0.413 | 0.385 | 0.48 | 8.9 | 0.48 | 0.086 | 0 | 5 | 0 | 61s* |
| v3: + monotone lanes (one band per milk child) | 0.386 | 0.366 | 0.43 | 8.7 | 0.50 | 0.079 | 0 | **0** | 0 | 6.8s |
| v4: + columns widen under chord (`fishbone.png`, split=5, 26 units) | 0.409 | 0.389 | 0.45 | **4.3** | **0.31** | 0.099 | 0 | 0 | 0 | 5.3s / 9ms |
| v5: v4 with split=8, 73 units (`split8.png`) | **0.445** | **0.424** | 0.46 | 6.3 | 0.39 | **0.044** | 0 | 0 | 0 | 44s / 8ms |

*v2's 61s came from the old unmemoised nested lane computation.

- **Coverage.** v5 has 3.1× the baseline coverage, and blocks alone already cover 0.42. It misses the §2.4 estimate of 45–60% for blocks only.
- **Centroid.** v5 is within the 0.05R target, against 0.274 today.
- **Angular balance.** It misses the target: max/min ≤ 1.6 wanted, best was 4.3.
- **Overlaps.** Zero block overlaps and zero gutter violations: no pair is closer than 16px.
- **Trunks.** Zero trunk∩block and zero trunk crossings, checked on rects. Junctions are allowed only between a spoke and its own rib, and between a rib and its own stubs.
- **Runtime.**
  - Layout for fixed cuts is 8–9ms.
  - Searching for the cuts takes 5–44s. That is because every (start, length) run is memoised and refilled under 3 side widths × 22 R steps.
  - For production, freeze the cuts in config (the spec already suggests this), or search only near area-balanced cuts.

### Contiguity
- **Contiguous in sequence: 100% by construction.** Every subtree is a consecutive run of columns and quadrants.
- **As bbox regions: low.** With the gutter as tolerance, 0/20 multi-block subtrees are one connected region. Allowing the gap across a rib (2G + 60), 5–12 of 20 pass.
- **Why.** Blocks alternate sides of a rib (no "≥3 blocks keep one side" rule yet). Units also split across quadrant seams: v5 splits Homogenised, Pasteurised, Skimmed and Fresh across two quadrants, and they fork at milk.
- **The metric does not count trunks.** Most of these "breaks" are linked by their own rib, so a trunk-aware connectivity test would score much higher.

## Failures and fixes along the way
- **Cheese was emitted twice.** The disc check keyed on `rennetCurd`, but `lacticCheese` came first in DFS. Fixed.
- **Too many units.** Without the duplicate cheese, A_tot/8 broke Raw cream into ~30 single-block units, and the O(u⁴) cut search ran for minutes. Replaced it with greedy min-max per rotation.
- **Trunks over blocks (19, then 5).**
  - Cause: per-node Sankey lanes (`t(w)` per node, split into children at stations) are not monotone with ^0.6. The children's lanes sum to more than the parent's, so a spoke got *wider* after a station and ran under the previous column's blocks. Rib segments were also wider than the reserved rib.
  - Fix: one band per milk child, `t(Σ remaining weight)`. That is monotone, so there are no conflicts. The cost is that lanes no longer split visually per station.
  - The spec's "lane splits into children, Sankey style" needs either additive widths or reserving the max-over-suffix width.
- **Short columns.** A fixed side width S closed a column whenever the next block had no variant ≤ S, which left most rows ~800px long under a ~2000px chord. Letting the column widen while all sides stay under the chord fixed that: bins max/min went from 8.7 to 4.3.
- **The cheese quadrant stays mostly empty.** Cheese is ~1/3 of all area and its square needs R ≳ 2650 by itself.
  - With 26 units, its neighbours in the cyclic order are big units, so the greedy gives the cheese quadrant only 1–4 blocks. The arc beyond and below the square stays white.
  - Finer units (split=8) help coverage and the centroid, but the balance is still 6×.
  - This is the main limit on roundness. Options:
    - let quadrant runs be non-contiguous for small leftover units (breaks DFS order);
    - place cheese on the diagonal between two quadrants as a shared corner piece;
    - give the cheese disc a real circle footprint so that rows can fill its corners.

## Not done
- Spiral/Wordle runner-up. I ran out of budget, and the pinwheel converged, so the fallback was not needed.
- Rounded corners and lane ordering inside bands.
- The "≥3 blocks per side" rule and same-parent backfill.
- Station labels on lanes. Stations are small blocks instead.

## Verdict
The pinwheel converges and is planar by construction: zero overlaps, zero trunk/block hits, zero crossings. It reaches 0.41–0.45 ink coverage (3× today), with the centroid at 0.04–0.10R and layout in under 10ms. The weak spot is angular balance (max/min 4–6), driven by the single 1772² cheese block taking a whole quadrant's corner. Freeze the cuts, fix lane widths to be monotone, and work on placing cheese before tuning anything else.
