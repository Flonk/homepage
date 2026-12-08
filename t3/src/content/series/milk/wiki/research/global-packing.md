# Global packing of the milk map: blocks around milk

Scope: the GLOBAL level only. The input is a few hundred rectangular blocks. Each
block has 1–4 column variants (aspect range ~0.3–3), an entry port, mirroring, and
optionally a staircase outline (see the sibling note `subtree-packing.md`, §3.1).
The blocks hang off a tree rooted at milk. The output is a position and variant
for every block, plus thick trunk arrows from milk to every block port. Hard
constraints: no overlaps, no crossings (trunk/trunk, trunk/block), upright text.
Soft goals: ink coverage of the milk-centred circle ≥ 30% (today 13–14%),
balanced over 16 angular bins, and readable as a tree.

Sources: three short web-research passes. Items marked (unverified) come from
search snippets or general knowledge, not from reading the paper.

---

## 0. Why the polar treemap failed, as one sentence each

1. **Rectangles in wedges.** An annular sector of angle θ at radius r holds an
   axis-aligned rectangle only in its inscribed box. For the narrow inner rings
   and steep wedges (near 45°, 135°, …) that box is a small part of the sector.
   Every ring loses its corners, so the losses compound outward.
2. **The area went on angle, not on fit.** Squarified sector sizing gives each
   subtree area in proportion to its weight. It does not care whether that
   area is in a usable shape, so wide pills end up stranded in tall, thin slivers.
3. **Spines in the middle of sectors** cut each sector into two still worse
   half-wedges.

Lesson for every candidate below: **the container geometry must be
rectilinear where the blocks are**. Use circular geometry only as the outer
*envelope*, never as cell walls. Every radial tool found in the research
(yFiles RadialTreeLayout and CompactDiskLayout, OGDF Balloon, ELK Radial)
treats rectangles as their bounding circles. That is the same density loss
in another form.

---

## 1. Candidates compared

Legend: **Read.** = can you follow milk→…→product (subtree contiguity and
trunk planarity). **Dens.** = expected ink coverage of the bounding circle
with ~0.8h gutters. **Uneven** = handling of 100:1 block area ratios.
**Trunks** = how arrows get routed. **Det.** = determinism and stability.
**Cost** = runtime for ~300 blocks in JS.

### 1.1 Polar / sunburst / radial space-filling (RSF, InterRing)
- Read.: excellent in principle. Nesting is exact and trunks go down the middle.
- Dens.: poor for upright rectangles (§0), 10–20%. The practitioner reports
  (Plotly, ApexTree, Monfera) all give up on inner-ring labels: they rotate or
  shrink the text, or drop labels
  (https://monfera.github.io/portfolio/pages/circline_text.html,
  https://apexcharts.com/apextree/docs/radial-layouts/).
- Verdict: **rejected.** This is the failed approach.

### 1.2 Balloon trees (Lin & Yen; yFiles RadialTreeLayout; OGDF BalloonLayout)
- Idea: each subtree is a disc around its parent, and child discs sit on a
  ring around it. Lin & Yen's SNS variant sizes discs by subtree size
  (https://jgaa.info/index.php/jgaa/article/view/paper153,
  https://ogdf.github.io/doc/ogdf/classogdf_1_1_balloon_layout.html,
  https://docs.yworks.com/yfiles-html/api/RadialTreeLayout/).
- Read.: very good. Trees are planar by construction, and subtrees are discs.
- Dens.: discs inside discs. Even ideal circle packing reaches ~60–80%, and
  each level multiplies that. On top of that comes the circumcircle loss for
  a 4:1 rectangle (rectangle area / circumcircle area ≈ 4/(π·4.25) ≈ 30%).
  Expect 10–20%.
- Uneven: handled through radii, but one huge child forces a huge ring of
  empty space.
- Trunks: straight spokes, thick spokes collide at small rings.
- Det. and cost: deterministic, O(n), fast.
- Verdict: **rejected** for density. Its good idea is "child sector angle
  given by subtree size", which the recommendation keeps as a *target*.

### 1.3 Hierarchical circle packing (d3.pack front chain) with rectangles inside
- Idea: each subtree becomes a circle of its area, packed with the front-chain
  method (Wang et al. CHI 2006, d3.pack). Rectangles are then drawn inside
  the leaf circles
  (https://vtk.org/doc/release/6.3/html/classvtkCirclePackFrontChainLayoutStrategy.html).
- Read.: subtrees are contiguous. Trunks are not part of the model: there is
  no channel from the parent to the child circle, so arrows must squeeze
  through tangent points.
- Dens.: circles in circles (≈ 0.6–0.75 per level), then a box in a circle
  (≤ 64% for a square, ~30% for 4:1). Overall 10–25%.
- Uneven: OK. VTK warns of breakage near 1000:1 radius ratios.
- Det. and cost: deterministic and fast.
- Verdict: **rejected**. It nests round containers around square content.

### 1.4 Circle-pack blocks, then backfill gaps
- Idea: pack the block circumcircles (CompactDiskLayout style,
  https://docs.yworks.com/yfiles-html/dguide/compact_disk_layout/), then
  shrink each disc to its rectangle and backfill the freed space with small
  blocks.
- Read.: yFiles CompactDisk explicitly does not preserve tree structure.
  Backfilling scatters small subtrees, which breaks contiguity.
- Dens.: could reach 35–45% after backfill, but trunks have no space.
- Verdict: **rejected.** Density bought by giving up the tree.

### 1.5 Voronoi / power-diagram treemaps
- Idea: weighted Voronoi cells nested by hierarchy inside a circle. Lloyd
  iterations run on power diagrams at O(n log n) each (Nocaj & Brandes,
  https://diglib.eg.org/items/db5f73df-5825-4470-8c3f-3591417a1095;
  d3-voronoi-treemap, https://github.com/kcnarf/d3-voronoi-treemap; an
  orthogonal variant exists, https://arxiv.org/pdf/1904.02348).
- Read.: subtrees are perfectly contiguous cells, and the circle is filled
  100% by cells.
- Dens.: the *cells* fill the circle, but the cells are convex polygons. A
  rectangle inscribed in a random convex cell averages ~50–60%, and the
  rectangle itself is only partly filled by the block. Trunks need cell
  boundaries as channels. Net 20–30%, and the shape is irregular.
- Det.: iterative and seed-dependent, so a small data change reshuffles cells.
  Cost: tens of iterations × hundreds of sites, about 100–500 ms.
- Verdict: **rejected** as primary. It is the polar treemap problem again,
  with polygons in place of wedges.

### 1.6 Word-cloud spiral placement (Wordle, d3-cloud)
- Idea: largest first, each item walks an Archimedean spiral out from a
  target point until it stops colliding. Collision tests use a
  quadtree/bitmask (https://www.jasondavies.com/wordcloud/about). Semantic
  variants keep adjacency (Barth, Kobourov et al.,
  https://arxiv.org/abs/1304.8016v1, https://arxiv.org/pdf/1311.4778).
  EdWordle uses rigid bodies (https://visvar.github.io/pub/wang2017edwordle.html).
- Read.: none by default. Size order destroys tree order. If you instead
  place in DFS order with a target angle per subtree, contiguity is mostly
  kept, but there is no guarantee and no trunk space.
- Dens.: the best of all for pure rectangles. Word clouds reach 50–70% of
  their convex hull, and the result is naturally round and centred.
- Uneven: excellent. Big items first, small ones fill the cracks.
- Trunks: must be added afterwards, and the free space is a fractal of small
  cracks, so thick arrows will not fit.
- Det.: yes with a fixed spiral and no RNG, but unstable: one changed block
  ripples through everything placed after it.
- Cost: O(n · steps), well under 100 ms for 300 rectangles on a grid index.
- Verdict: **runner-up material** if paired with trunk *reservation*
  (§3, rank 2).

### 1.7 Force-directed with rigid rectangles plus overlap removal (PRISM, VPSC/cola, FA2)
- Idea: run a force or radial-stress layout of the block tree, then remove
  overlaps. Chen et al. compared the algorithms: VPSC and RWordle-L score
  best on quality, VPSC also on runtime and movement, PRISM is middling and
  slow on small graphs, and plain scaling is the least compact
  (https://arxiv.org/abs/1908.07363v1). VPSC is in WebCola. Gray et al.
  apply this to readable tree layouts (https://arxiv.org/pdf/2305.09925).
- Read.: good *topologically*, because tree springs keep subtrees nearby.
  But overlap removal pushes things apart without ever pulling them
  together, so gaps remain. Trunk crossings are not prevented.
- Dens.: 20–35%. Overlap removal removes overlap but does not compact. You
  need an extra compaction pass (ELK SPOrE,
  https://eclipse.dev/elk/reference/algorithms/org-eclipse-elk-sporeCompaction.html).
- Det.: needs a seeded start. Force layouts drift between data versions.
- Cost: 300 bodies × ~300 iterations, roughly 50–300 ms. VPSC itself is fast.
- Verdict: useful only as a **polish pass**, not as the method.

### 1.8 Rectangle bin packing (Skyline, MaxRects, Guillotine) adapted to a disc
- Idea: Jylänki's survey heuristics, public-domain code
  (https://github.com/juj/RectangleBinPack). They pack into a rectangular
  bin, so for a disc you give each row/skyline a width limit from the circle
  chord. Circle-container research (Bouzid & Salhi 2020; Lai et al. 2025,
  skyline plus VNS,
  https://leria-info.univ-angers.fr/~jinkao.hao/papers/LaietalEJOR2025.pdf)
  uses metaheuristics for ≤ ~100 items, which is too slow and ignores trees.
- Read.: none by default. But the **skyline** structure is ordered and
  directional, which makes it easy to impose an order and a trunk channel
  (see §2).
- Dens.: skyline/MaxRects reach 80–90% of the bin. Under a chord-limited
  envelope expect 60–75% before gutters and trunks.
- Det.: fully deterministic and stable for prefix-preserving changes.
- Cost: milliseconds.
- Verdict: **the core of the recommendation**, run inside an ordered,
  trunk-first frame.

### 1.9 Tidy and compact tree drawings with sized nodes (graph-drawing literature)
- Non-layered tidy trees: van der Ploeg, O(n), variable width and height
  (https://ir.cwi.nl/pub/21856; d3-flextree,
  https://github.com/Klortho/d3-flextree). Minimum-width layered drawing of
  sized boxes: reordering children cuts width ~20% at the median, and
  ordering is NP-complete (Wallinger, Navarro, Kobourov, GD 2026,
  https://arxiv.org/abs/2607.27445). HV-drawings: disjoint nested subtree
  boxes, O(n log n) area for general trees (survey
  https://arxiv.org/pdf/1410.1006, handbook chapter
  https://cs.brown.edu/people/rtamassi/gdhandbook/chapters/trees.pdf).
  yFiles CompactSubtreePlacer/AspectRatioSubtreePlacer choose a child
  arrangement for a target aspect ratio
  (https://docs.yworks.com/yfiles-html/api/CompactSubtreePlacer.html).
  ELK rectpacking (https://eclipse.dev/elk/blog/posts/2022/22-08-31-rectpacking.html).
- Read.: excellent. **HV/slicing ideas give disjoint subtree rectangles, and
  trunks along the cuts can never cross.**
- Dens.: high inside a rectangle. None of these methods is radial.
- Verdict: **steal the slicing/HV composition** for the inside of each arm.
  Also steal the VLSI *shape curve* idea: Stockmeyer's optimal orientation
  of cells in slicing floorplans combines each child's set of (w, h)
  variants into the parent's Pareto set in linear time (Stockmeyer 1983,
  Information and Control 57, https://doi.org/10.1016/S0019-9958(83)80038-2,
  unverified link). The blocks' variant menus are exactly these shape curves.

### 1.10 Trunk routing after placement (orthogonal, metro, Steiner, flow maps)
- Orthogonal connector and hyperedge routing with nudging (Wybrow, Marriott,
  Stuckey, GD 2009, https://www.doi.org/10.1007/978-3-642-11805-0_22;
  hyperedges https://www.doi.org/10.1007/978-3-642-31223-6_10). Nudging is
  reported slow at interactive rates
  (https://arxiv.org/pdf/1612.05064.pdf).
- Ordered bundles, metro style: route, order the lines within each bundle,
  then separate them into channels, with no overlaps and crossing-minimal
  order (Pupyrev et al., https://arxiv.org/pdf/1209.4227; MS patent
  US9443334B2, so reimplement the idea, not the code).
- Flow maps via spiral trees: crossing-free, obstacle-aware with a
  2-approximation, and NP-hard to compute exactly (Buchin, Speckmann,
  Verbeek, https://pure.tue.nl/ws/files/3460233/707263322215746.pdf).
  Obstacle-avoiding rectilinear Steiner arborescences exist in VLSI
  (https://home.engineering.iastate.edu/cnchu/pubs/c59.pdf).
- Key finding: **every post-hoc router assumes free space exists.** VLSI
  answers this by reserving channels *during* placement, by inflating
  cells or keeping channels at a minimum width
  (SimPLR, https://web.eecs.umich.edu/~imarkov/pubs/conf/iccad11-simplr.pdf).
  Thick trunks make this mandatory: **reserve the trunk channels first, then
  pack.**

### Summary table

| Approach | Read. | Dens. (est.) | Uneven | Trunks | Det./stable | Cost |
|---|---|---|---|---|---|---|
| Polar / RSF | ✔✔ | 10–20% | ✘ | spine | ✔ / ✔ | fast |
| Balloon | ✔✔ | 10–20% | ~ | spokes | ✔ / ✔ | fast |
| d3.pack + rects | ✔ | 10–25% | ✔ | ✘ none | ✔ / ~ | fast |
| Circle pack + backfill | ✘ | 35–45% | ✔ | ✘ | ✔ / ✘ | fast |
| Voronoi treemap | ✔✔ | 20–30% | ✔ | cell walls | ~ / ✘ | 100–500 ms |
| Spiral (Wordle) | ✘ (✔~ if DFS order) | 45–60% | ✔✔ | ✘ cracks | ✔ / ✘ | <100 ms |
| Force + VPSC/PRISM | ~ | 20–35% | ~ | post-hoc | ~ / ✘ | 50–300 ms |
| Chord-limited skyline | depends on frame | 45–60% | ✔ | needs frame | ✔ / ✔ | ms |
| Slicing / HV composition | ✔✔ | high in a box | ✔ (split) | along cuts ✔✔ | ✔ / ✔ | ms |

(✔ marks are on a three-step scale: ✘ poor, ~ middling, ✔ good, ✔✔ excellent.)

---

## 2. Recommendation (rank 1): pinwheel fishbone, a trunk-first chord-limited skyline

One sentence: **four orthogonal spokes leave milk in a pinwheel. Each spoke
serves one quadrant through perpendicular ribs. Each rib is a fishbone
column of blocks whose length follows the circle chord. Trunks run only
along spokes and ribs, which are reserved before any block is placed, so
crossings are impossible by construction and density comes from a skyline
fill under a circular envelope.**

### 2.1 Shape

```
            NW: rows hang left off the N spoke    NE: columns stand on the E spoke
                                          ║
     ▭▭▭▭ ▭▭▭ ▭▭▭▭ ──┐                    ║   ┌─┐
   ▭▭▭▭▭ ▭▭▭▭ ▭▭▭▭▭ ─┤                    ║ ┌─┤▭├─┐ ┌─┐
  ▭▭▭▭ ▭▭ ▭▭▭▭▭ ▭▭▭ ─┤                    ║ │▭│▭│▭│┌┤▭├┐
 ▭▭▭ ▭▭▭▭ ▭▭ ▭▭▭▭▭▭ ─┤                    ║ │▭│▭│▭││▭│▭│┌─┐
 ▭▭▭▭▭ ▭▭▭ ▭▭▭▭ ▭▭▭ ─┴────────────────────╢ │▭│▭│▭││▭│▭││▭│
                                     ┌──────┐└─┴┬┴─┘└─┬─┘└┬┘
  W spoke ═══════════════════════════│ MILK │════╧══════╧═══╧═══  E spoke
            ┌┬─┐┌─┬─┐┌─┬─┐           └──────┘
            │▭│▭││▭│▭││▭│▭│           ╟─ ▭▭▭▭ ▭▭▭ ▭▭▭▭▭ ▭▭▭▭
            └─┤▭││▭│▭││▭│▭│           ╟─ ▭▭ ▭▭▭▭▭ ▭▭▭▭ ▭▭▭▭▭
              └─┘└─┤▭││▭│▭│           ╟─ ▭▭▭▭ ▭▭▭▭ ▭▭▭ ▭▭▭
                   └─┘└─┤▭│           ╟─ ▭▭▭ ▭▭▭▭▭ ▭▭
                        └─┘           ║
   SW: columns hang off the W spoke   S spoke   SE: rows run right off the S spoke
```
(Schematic, gaps exaggerated. Columns really abut with gutter g, and column
heights and row lengths shrink toward each quadrant's outer edge, so the
envelope follows the circle. Each column has its rib trunk up its middle,
with blocks on both sides.)

Rough version, envelope only. Each quadrant is a histogram under a quarter
circle, and the four are rotated 90° from one another (a pinwheel):

```
              . - ~ ~ ~ - .
          .'  ████ ║ ▌▌▌▌▌   '.
        .  ██████ ║ ▌▌▌▌▌▌▌    .
       :  ███████ ║ ▌▌▌▌▌▌▌▌    :
       : ════════ M ══════════  :      ║ ═ spokes (thick, tapered)
       :    ▐▐▐▐▐▐▐ ║ █████████ :      █ rows,  ▌▐ columns
        '   ▐▐▐▐▐▐  ║ ███████  '
          '.  ▐▐▐▐  ║ █████ .'
              ' - ~ ~ - '
```

Why a pinwheel and not four spokes each with ribs on both sides? Ribs on
both sides of the E spoke would fill NE *and* SE, and the N spoke's ribs
would then also want NE. A pinwheel gives every quadrant exactly one spoke
and one rib direction. That direction alternates between vertical columns
(NE, SW) and horizontal rows (NW, SE), and both suit upright wide pills:
columns stack combs, and rows lay blocks side by side.

### 2.2 How it stays readable as a tree

- **Order = DFS order.** Lay out top-level subtrees in a fixed cyclic order
  around milk. Inside each one, children come in DFS order. The global
  sequence of blocks is cut into consecutive *quadrant runs*, which are cut
  into consecutive *rib runs*, which fill each rib from the spoke outward.
  Therefore **every subtree occupies a contiguous interval of ribs along its
  spoke, and a contiguous run within each rib.** The 2D region is a
  connected band.
- **Trunks are a tree of nested intervals.** A spoke is a bundle of parallel
  lanes, one lane per open subtree, like metro lines. A subtree's lane leaves
  the spoke where its first rib starts. Because intervals along the spoke
  are nested (laminar), ordering the lanes by "peels off sooner = closer to
  the rib side" gives zero crossings. This is the special case where
  metro-line ordering is trivial (Pupyrev et al.'s ordered bundles, with no
  optimisation needed). The same holds inside each rib.
- **Intermediate nodes** (e.g. milk → cheese → hard cheese → Alpine family
  block) are drawn as **station labels on the lane** at the point where they
  split. Optionally a thin bracket along the side of their band of ribs
  makes the band visible as a region.
- **No crossings by construction.** Trunks live only in reserved channels:
  the spoke corridor, the rib corridors, and the short stub from rib to
  block port. Blocks never sit in channels.

### 2.3 Spec for the implementer

Inputs: the tree; blocks `B` with variants `{w, h, port}` and mirroring;
trunk width `t(n) = t0 + k·sqrt(products below)` (or whatever the design
uses); gutter `g ≈ 0.8h`; milk footprint `m × m`.

**Step 1: pick the global units (split the huge subtrees).**
- `A_tot = Σ block area` (best variant, plus gutter).
- Start with milk's children as units. Repeatedly *expand* the largest unit
  into its children while it exceeds `A_tot/8` or while a single block
  exceeds the largest rib capacity (≈ `R·colW` as estimated in step 3). An
  expanded node becomes a station on the lanes. Its children stay
  consecutive in order, so contiguity survives. A single block that is too
  big even then is split by the block designer at its own children, giving
  sub-blocks plus a station.
- The result is a sequence of ~10–40 units in DFS order, each a run of
  blocks.

**Step 2: assign quadrants (balance).**
- Cut the cyclic unit sequence into 4 consecutive runs with area as close to
  `A_tot/4` as possible: try all rotations of the start point and choose the
  best max/min ratio. That is O(u²), trivial. A unit larger than
  `A_tot/4` (e.g. all of cheese) is expanded in step 1 until it can be
  split. Its children then occupy the end of one quadrant and the start of
  the next. Its trunk forks at milk into two spokes, and the station label
  sits at the fork. That is acceptable and still planar.

**Step 3: fill one quadrant (the core loop, shown for NE: E spoke, vertical
columns).** All four quadrants run the same code in local coordinates,
rotated by 0/90/180/270°. Text stays upright because only *positions* are
rotated, never blocks. Instead, rows (NW, SE) and columns (NE, SW) pick
different variants, and mirroring makes the spine and port face the trunk.
- Spoke corridor: along +x from milk's edge. Its width at x is the sum of the
  lane widths still open at x. It tapers, and is computed after the fill and
  reflowed once (see step 5).
- Column k starts at `x_k` (the previous column's end plus `g`). Its width is
  `colW_k`, a free parameter chosen from a few candidates
  (e.g. 1, 1.5 or 2 × the median block width plus the rib trunk width).
  Its height limit is the **chord** `H_k = sqrt(R² − (x_k + colW_k)²) − spokeHalfWidth`.
  Use the outer edge for a strict circle, or the centre of the column to
  allow slight bulging.
- Fill the column with blocks in sequence order, **fishbone style**. The rib
  trunk runs up the column; blocks attach left and right of it, ports facing
  the rib. Each block picks the variant that fits its side's width and has
  the lowest height. The next block goes to the shorter side (a two-stack
  skyline), *unless* that would split a subtree's run across sides in a
  zig-zag. In that case keep runs per side. Rule: a subtree with ≥ 3 blocks
  takes one side as a contiguous segment.
- If a column side has a gap taller than the smallest pending block of the
  *same* subtree, backfill it (look ahead ≤ 3 blocks, same parent only).
  This is the only reordering allowed.
- When the next block does not fit under `H_k`, close the column and open
  column k+1.
- Columns hold short blocks near the quadrant edge, where `H_k` is small,
  and tall ones near the middle. That is the histogram-under-arc shape.
- The quadrant also has a second boundary: the next spoke (for NE, the N
  spoke along +y). Column 0 starts at `x = milkHalf + gap`, and the region
  `x < N-spoke width` is reserved for that spoke.

**Step 4: fit R (and balance).**
- Binary search the smallest `R` for which all four quadrants fit
  (~20 iterations). Each iteration is O(blocks × variants). With 300 blocks
  × 4 variants × 20 iterations that is 24k fits, so < 20 ms.
- Per quadrant, also search over the few `colW` candidates (or let each
  column choose its own width greedily), and keep the lowest R.
- Balance: if one quadrant needs a much larger R than the others, move one
  boundary unit across (step 2) and repeat. In the end all quadrants use
  the same R.

**Step 5: trunks.**
- Lane width = `t(subtree)`. Spoke width at x = Σ open lanes. Lanes are
  ordered by peel-off position, nearest to the columns first. Lanes inside a
  rib follow the same rule.
- Since the actual spoke width is known only after the fill, run steps 3–4
  with an *estimated* spoke width (from the quadrant's area share), then
  recompute and refill once. This converges in practice because the width
  is a sum over the quadrant, which barely changes.
- The corner at milk: the four spokes leave milk's four sides. Milk's box
  side must be ≥ the widest spoke.
- Bundling: a lane runs as one band until its station, then splits into its
  children's lanes, Sankey style. Draw turns from the spoke into a rib as
  rounded orthogonal bends (radius ∝ lane width). The lanes inside a turn
  are concentric, so they never cross.
- Stub from rib to block port: ≤ 1 bend, never longer than the gutter plus
  half the block width, because the block was placed against the rib.

**Step 6: optional polish.**
- Push columns toward the spoke and rows toward milk with a 1D compaction
  along the rib (ELK SPOrE / VPSC-style 1D, ordered, so no swaps). Then
  re-centre the ink centroid on milk with a translation check (the
  ink-weighted centroid should be within 0.05R of milk).

**Determinism:** no RNG, and ties are broken by node id. Stability: adding
or removing one block shifts only the blocks after it in its quadrant
(prefix-stable). Quadrant cuts can move, so freeze them in config once you
are happy with them.

**Runtime:** dominated by step 4, ~20 iterations × O(n·v), tens of
milliseconds. Routing is O(n). Well under 300 ms.

### 2.4 Expected density

- A histogram of columns of width c under a quarter circle of radius R
  fills ≈ 1 − (c / R)·0.6 of it. For R ≈ 8c that is ~90%.
- Minus gutters: blocks of ~4h × 3h with 0.8h gutters keep ~70%.
- Minus the inside of blocks being only partly ink: ignore this if ink =
  block bbox, as today's metric presumably does (check).
- Minus the spoke and rib channels: ~10% of area. They count as ink if
  trunks are counted.
- Estimate: **block bbox coverage ≈ 45–60%** of the milk-centred circle, and
  ≥ 30% even with pessimistic gutters. That is 3–4× today's figure.

### 2.5 Risks and mitigations

- **Square-ish rather than round** if R is limited by one long column. The
  chord limit already rounds it. Measure the bins (§4) and, if needed, use
  the column centre for `H_k` so ragged outer edges straddle the circle.
- **Spoke width near milk** with ~1000 products: if t is linear in the
  product count, the spokes eat the centre. Use sqrt or log scaling, and cap
  lane width.
- **Pinwheel chirality reads as "spinning".** Mirror the rule (rows NE, SW)
  if the art direction prefers that. Either is planar.
- **Deep chains** above blocks (station after station on one lane) read as
  a labelled metro line. That is intended, not a bug.

---

## 3. Runner-up (rank 2): ordered gravity spiral with reserved trunk corridors

One sentence: **Wordle-style placement, but in DFS order with a target angle
per subtree. Each block is placed at the nearest free spot to milk within
its subtree's angular window, and a trunk corridor from the block's port
toward its parent's port is reserved before the next block is placed.**

- Subtree angular windows come from area shares, as in balloon trees: the
  windows are targets, not walls.
- Candidate positions are MaxRects-style corner points of the placed set,
  plus points on an Archimedean spiral from the window's centre ray.
  Score = distance to milk + λ·angular deviation + μ·distance to the
  parent's port − ν·contact perimeter (to reward snug fits).
- Reservation: after placing block b, rasterise its trunk path (an L-shaped
  orthogonal path to the parent's port, or along the parent's corridor)
  inflated by `t(b)/2` into the occupancy grid, so later blocks avoid it.
  Corridors of siblings merge into the parent's corridor, which gives the
  bundling for free.
- Routing: the reserved corridors *are* the routes. Order the lanes inside a
  shared corridor with the nested-interval rule from §2.2.
- Pros: rounder and denser (estimate 50–60%), with no visible quadrant
  seams.
- Cons: contiguity and planarity hold only by heuristics. Corridors reserved
  early block later placements and fragment space. It is unstable, so one
  change ripples outward. It needs repair passes (VPSC, reroute) and a
  validator. Expect several weeks of tuning, against days for rank 1.

Rank 3 for completeness: a **force layout of unit composites plus VPSC
overlap removal plus SPOrE compaction, then ordered-bundle routing**
(Pupyrev). It is a standard toolchain but has the worst trunk guarantees.

---

## 4. Measuring success

Compute these on the final geometry, in a headless script (the existing
`ink.mts`/`metrics.mts` style).

1. **Ink coverage.** `R* = max` distance from milk's centre to any ink
   corner (blocks, trunks, labels). Use the 99th percentile corner if one
   outlier dominates, and report both. Rasterise all ink (block bboxes plus
   trunk polygons) at 2–4 px into a grid and count the ink cells inside the
   circle `R*`. Coverage = ink / (π R*²). **Target ≥ 30%. Rank 1 should
   reach 45%+.** Also report blocks-only coverage, so trunks cannot inflate
   the number.
2. **Angular balance.** 16 bins of 22.5° around milk. Ink area per bin,
   using the same raster with `atan2` per cell. Report `max/min` (target
   ≤ 1.6) and the coefficient of variation (target ≤ 0.2). Also report
   ink-centroid offset / R* (target ≤ 0.05). Optional: per-bin radial
   extent at the 95th percentile, `max/min ≤ 1.3`, which is roundness.
3. **Zero overlaps.** Pairwise block bbox intersection with gutter `g/2` on
   each side, swept with a sort and line. Count = 0.
4. **Zero crossings.**
   - Trunk polygon vs trunk polygon: no intersection except at declared
     junctions, where a parent lane splits into children.
   - Trunk vs block: no intersection except the block's own port stub.
   - Count = 0 for both.
5. **Tree readability proxies.**
   - Contiguity: for every subtree, the union of its blocks' bboxes inflated
     by g is one connected component. Report the % of subtrees that pass
     (target 100%).
   - Route stretch: trunk length from milk to each block port ÷ Euclidean
     distance. Report the median (target ≤ 1.5) and the 95th percentile
     (target ≤ 2.5).
   - Bends per root-to-leaf route ≤ 4.
6. **Runtime.** Layout plus routing measured in the browser, median of 5
   runs, < 300 ms.

---

## 5. One-paragraph verdict

Upright rectangles want rectilinear containers. Thick, crossing-free trunks
want channels reserved before packing. A circle can only be the outer
envelope. The **pinwheel fishbone** meets all three: four spokes, chord-limited
fishbone columns and rows, DFS-ordered fill, and laminar lanes. It is
deterministic, prefix-stable, tens of milliseconds, planar by construction,
and should land at roughly 45–60% coverage. If its quadrant seams or square
corners look too mechanical, the **ordered gravity spiral with reserved
corridors** is the rounder, denser and riskier alternative.
