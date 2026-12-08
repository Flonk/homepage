# Packing small subtrees: a first-principles redesign

Scope: how to draw one parent with ~2–15 children (mostly leaves, some edges
carrying a process card, a few children with their own small subtrees) so the
block is compact, calm and legible, and so thousands of such blocks tile into
a dense, roughly circular map of ~1000 nodes. No regard for any existing code.

Running example (from the crop): `Milk --[HEAT]--> Khoa`; Khoa's children are
`Khoa sweets` (a grouping node), `Palkova`, `Pastillas de leche`, and
`So` (via a `BOIL DOWN` card). `Khoa sweets` has 7 leaves: Mathura peda, Peda,
Barfi, Dharwad peda, Gulisua, Gulab jamun, Kheersha.

What is wrong with the current drawing, named precisely:

- **Seven edges say one thing.** Every sweet gets its own arrow out of a shared
  trunk, each with two or three rounded bends. Seven parallel loops encode a
  single fact ("these are Khoa sweets"); the eye has to trace each one to learn
  nothing new. Tufte would call almost all of that ink non-data ink.
- **Zig-zag columns.** Children alternate between a left and a right column at
  staggered heights, so there is no shared left edge, no reading order, and
  every row is a different shape. Alignment is the cheapest calm there is and
  it is thrown away.
- **Edges cross the reading path.** Left-column arrows run *under* right-column
  pills and back out ("loop out and around"); the trunk sits between columns.
- **Long bus.** Khoa's own trunk runs the full height of the sweets block to
  reach `So`, `Palkova`, `Pastillas` below, so the unrelated siblings read as
  further members of the sweets list.
- **A grouping node drawn as a product.** `Khoa sweets` is not a thing you make
  from Khoa the way Palkova is; it is a label for a set. Drawing it as a pill
  with an arrow into it, and arrows out of it, promotes a category to an
  object.

---

## 1. Survey: how good designers draw small fan-outs

Each style below has the idea, what it is good at, and how it fits a ~4:1 photo
pill with an upright name. URLs were found by two web-research passes, some of
them from search snippets only. Where a reference could not be confirmed, the
entry says so.

**Stacked leaves / hanging org chart (single spine, short ticks).**
Org-chart tools solved this exact problem: a manager with many reports who
have no reports of their own. draw.io's *Stacked Leaves* org layout puts
childless children in one column beside a stem; its *Fishbone* option puts
them in two columns along one spine
(https://www.drawio.com/docs/manual/layouts/org-chart-layout/). Office's
"hanging" SmartArt layouts do the same, with the manager on one side and the
reports aligned vertically on the other
(https://support.office.com/en-us/article/93426f9c-d436-4bed-9488-1c6b3e124d71,
demo at https://highcharts.com.cn/demo/highcharts/organization-hanging).
- *Fit:* excellent for wide pills. A column of wide labels stacks densely, and
  one spine replaces N wires.

**Indented list / file tree ("horizontal tree").** Manuel Lima's *The Book of
Trees* groups classification trees, dendrograms and software file displays
under "horizontal trees" (summary at
https://fs.blog/the-book-of-trees-manuel-lima/). BALKAN OrgChartJS falls back to
an indented "tree list" for big or deep hierarchies
(https://balkan.app/OrgChartJS/Docs/Blog/introducing-tree-list).
- *Fit:* this is the reading form everyone already knows. Nesting is shown by
  indent, and each level has exactly one spine.

**Bracket / brace trees.** These are the classic form of taxonomic and
genealogical tables, and of Haeckel's and Schleicher's trees, where the branching
point itself shows the grouping (https://www.lindahall.org/ernst-haeckel/,
https://mun.ca/biology/scarr/Haeckel_Tree_of_Life.html). Tournament brackets are
the modern version: one bracket per pair or set.
- *Fit:* very little ink per set, but it grows horizontally. It suits
  left-to-right growth.
- *Gap:* no good web source turned up for Bertin- or Ramus-style brace
  diagrams.

**Family-tree sibling bar.** This is the genealogy convention: a horizontal bar
under the parent with a drop line to each sibling. It is also the default "bus"
in org charts (yFiles `BusNodePlacer`, see below).
- *Fit:* poor with 4:1 pills. A row of 8 wide pills is about 32 pill-heights
  wide, so it only works for N ≤ 3.

**Container / card with chips (no edges).** Wikipedia's taxobox shows a whole
lineage as a stacked box of rank → name rows with no connectors at all
(https://en.wikipedia.org/wiki/Wikipedia:Automated_taxobox_system). The
periodic table and its many "periodic table of X" imitations use position in a
grid plus a tinted block as the only grouping cue. NN/g's guidance on *common
region* says to try proximity first, use a container when proximity is not
enough, and avoid decorative boxes (https://www.nngroup.com/articles/common-region/).
- *Fit:* the most compact option, and the right one for membership sets such as
  "Khoa sweets".

**Partition: icicle, sunburst, food and flavour wheels.** The SCA Coffee
Taster's Flavor Wheel (https://www.sca.coffee/research/coffee-tasters-flavor-wheel,
lexicon background at https://worldcoffeeresearch.org/work/sensory-lexic) and
Ann Noble's Wine Aroma Wheel
(https://www.winearomawheel.com/ann-noble-aroma-wheel.html) show a 3-level
hierarchy purely by adjacency of ring segments, again with no edges.
- *Fit:* great for a fixed vocabulary of short words. It does not suit photo
  pills or edges that carry processes. The idea worth borrowing is that
  **adjacency in the radial direction** can mean parent → child.

**Radial / balloon mini-fans.** In yFiles balloon layout every subtree becomes a
small circular fan around its parent, and the layout can interleave large and
small subtrees (https://yed.yworks.com/support/manual/layout/layout_balloon.html).
- *Fit:* cheap and space-filling for dots, but upright wide labels on a ring
  collide or leave wedges empty. Use it only at the global level, never inside
  a small block.

**Metro-map / lineage graphics.** Minna Sundberg's language tree sizes leaves
by speaker count (https://mymodernmet.com/comic-artist-illustrated-linguistic-tree).
MultiTree notes that some lineages need a graph rather than a tree
(https://aclanthology.org/L14-1019/).
- *Gap:* no citable NYT, Guardian, Reuters or Pudding fan-out graphic turned up
  in the search budget.
- *Fit:* the metro idea that carries over is labels sitting *on* line segments,
  which is how process cards should sit on ticks.

**Implicit vs explicit hierarchy.** Schulz, Hadlak and Schumann's design space
classifies edge representation as either *explicit* (node-link) or *implicit*
(inclusion, overlap, adjacency) (https://dblp.uni-trier.de/rec/journals/tvcg/SchulzHS11.html;
survey at https://cs.au.dk/~hjschulz/pdfs/schulz16.pdf; catalogue at
https://treevis.net). The recommendation in this document is a **hybrid**:
explicit edges for transforms, implicit inclusion for membership.

**Perception and ink.**
- Palmer (1992) showed that *common region* (an enclosing boundary) groups
  strongly. Palmer & Rock (1994) proposed *uniform connectedness*
  (https://link.springer.com/content/pdf/10.3758/BF03200760.pdf), although later
  work has debated how strong it is
  (https://experts.arizona.edu/en/publications/the-proper-placement-of-uniform-connectedness/).
- Tufte's *Envisioning Information*, ch. "Layering and Separation", has the
  "1 + 1 = 3" effect after Albers: two heavy lines close together create a third
  shape, the white channel between them. Clutter is a design failure, not a
  property of the data (commentary at
  https://cms633.github.io/Fall-2018/commentary/edward-tufte-layering-and-separation.html).
  The checked sources are secondary, so verify the wording against the book
  before quoting it.
- The current drawing's parallel rounded wires running beside a trunk are a
  textbook case of 1 + 1 = 3: the channels between the wires read as shapes.

### What the survey says, distilled

1. **One fact, one mark.** A set of siblings that share a parent is one fact.
   The good designs spend one mark on it (a bracket, a box, a spine, a shared
   colour band), never N marks.
2. **Containment and proximity beat connection for "belongs to".** Common
   region (Palmer 1992) is a stronger grouping cue than proximity, and
   connectedness (Palmer & Rock 1994) is strong too, but drawing N connectors
   to express membership is the expensive way to buy a cue that a box or a
   tight cluster gives for free.
3. **Lines are for things that happen.** Where an edge carries information
   (a process, a quantity, a direction that is not otherwise obvious), draw it
   and make it good. Where it only says "is a kind of", replace it.
4. **Alignment and a shared baseline** (Bertin's "ordered" reading; every
   typographic list ever) do the rest of the calming.
5. **Inter-group gap clearly larger than intra-group gap** (roughly 2:1 or
   more), so proximity itself draws the block boundaries in a dense map.

---

## 2. When edges carry information, and when to drop them

Classify every parent→child edge into one of three kinds before layout:

| Kind | Example | Draw as |
|---|---|---|
| **Transform with a named step** | Khoa –BOIL DOWN→ So | Explicit tick with the process card sitting *on* it |
| **Transform, unnamed/default** | Khoa → Palkova | Explicit short tick from a shared spine; no card |
| **Membership / "kind of" / grouping node** | Khoa sweets ⊃ {Peda, Barfi…} | No edges at all: containment (a card/tray), or a single bracket |

Rules that follow:

- **Grouping nodes become containers, not pills.** A node whose only role is
  to name a set (`Khoa sweets`, "Fresh cheeses", "Fermented drinks") is drawn
  as the *header* of a tray; its members are chips inside. The incoming edge
  lands on the tray's header port. No arrows inside the tray.
- **Direction is global, so arrowheads are mostly redundant.** If the whole map
  flows outward from Milk at the centre, every edge points away from the
  centre. Keep one arrowhead where an edge enters a block (or none at all) and
  drop per-leaf heads; the tick's attachment to the spine already says which
  end is the parent.
- **Width = downstream count belongs on the spine, not on N wires.** A comb
  spine can taper like a Sankey trunk: its width at any point equals the summed
  downstream weight of the children still to come. One tapering stroke reads
  as "most of the volume goes into the first branches" instantly, where N
  separate widths compete. Ticks to leaves get the minimum width.
- **Shared process gets hoisted.** If every child of a parent shares the same
  process (e.g. all sweets are "cook with sugar"), put one card on the edge into
  the block/tray header, not one per child. If most share it, hoist it and
  mark the exceptions.
- **Colour is a backup channel, not the primary one.** A faint tint of the
  tray, keyed to the family (e.g. warm tint for heat-concentrated products),
  makes membership readable at overview zoom where text is unreadable; it must
  never be the *only* cue (colour-blind readers, print).
- **Secondary parents (DAG edges) don't get long wires.** If a product also
  belongs elsewhere, show a small "also under X" marker/ghost chip in the
  second place rather than an edge crossing the map.

---

## 3. Packing rules for a block

### 3.1 The block contract

A block is the layout unit for "one parent + its children". It exposes to the
global packer:

- **Entry port**: the point where the incoming edge (from the grandparent)
  attaches: a side (`top`, `left`, `right`, `bottom`) and an offset along it.
  For a radial map this is "the side facing the centre".
- **Growth direction**: the direction away from the entry, i.e. outward.
- **A small menu of variants**, each with a bounding box `(w, h)`, entry port
  position, and a quality score. Typical: 4–8 variants spanning aspect ratios
  from ~0.3 (tall column) to ~3 (wide row). The global packer chooses one per
  block to fit its wedge/slot.
- **Outline (optional)**: a staircase or L-shape rather than a rectangle, so
  that the packer can nest a short neighbour into the notch beside a long
  column (skyline packing).

Text is always upright, and pills are wide (~4:1), so variants are *computed*
per orientation, not obtained by rotating. Mirroring (spine on the left vs.
on the right, ticks pointing right vs. left) is allowed and needed: blocks on
the left half of a circle mirror so that their spine faces the centre.

### 3.2 Shape variants (for N children, mostly leaves)

| Variant | Shape | Use when |
|---|---|---|
| **Comb-1** | Parent at top; one vertical spine down its inner edge; one column of children, each on a short horizontal tick | Default; N ≤ ~8; slot is tall (radial wedges far from the centre are tall and narrow along the radius) |
| **Comb-2 (double comb)** | Spine runs down the middle; children alternate *by row* left and right, **aligned in two clean columns, same row heights** | N ~ 6–15 and slot wider than tall-ish; never staggered |
| **Bracket** | Parent on the entry side, a square/curly bracket spanning a column of children on the far side | Horizontal growth (entry from left/right); N ≤ ~10 |
| **Tray k×m** | Parent (or grouping label) as the header of a box; children as a grid of chips, no edges | Membership-only children; N ≥ 4; any slot shape (k is free) |
| **Row** | Sibling bar under the parent with drop ticks | Only N ≤ 3 and slot very wide. Wide pills make rows explode horizontally, so rarely chosen |

Column count for trays and combs: choose `k ∈ {1,2,3,4}` with
`rows = ceil(N / k)`; fill **column-major** (down then across) so reading order
is a single top-to-bottom scan per column, like a newspaper. Uneven last column
goes short at the bottom, never at the top.

### 3.3 Spacing and alignment (in units of pill height `h`)

- Row pitch: `h + 0.3h` inside a block.
- Column gutter inside a block: `0.6h`, or the label column width if ticks
  are drawn between columns.
- Tick length (spine → child): `0.5h`. All ticks equal length, so all children
  share one left edge.
- Tray padding: `0.3h`; header band height: `1.0h` (header text a step
  heavier/larger than chip text).
- **Inter-block margin: ≥ `0.8h`**, i.e. at least ~2.5× the intra-block row gap.
  This is what makes dense blocks read as blocks without boxes.
- Indent for a nested sub-block: one tick length (`0.5h`) plus spine width, the
  outline convention.
- Pills in one column share width (= widest in that column) *or* share a left
  edge with ragged right; shared left edge is enough and saves area.
- Spine width: tapered per §2, min stroke `≈ 0.08h`, max `≈ 0.35h`. Corners:
  one rounded corner where the spine leaves the parent; ticks meet the spine
  at a square T (no fillets on ticks; fillets at T junctions make the
  "wiggles").

### 3.4 Where process cards go

- On the **tick**, between spine and child, in the same row: `spine ─[🔥 BOIL DOWN]─ So`.
  The card is a smaller, flatter chip (height ~`0.6h`); the tick grows by the
  card width + `0.2h` gaps for that row only, and the child pill shifts right.
  To keep the shared left edge, either (a) put card rows last, so their extra
  width hangs past the column's right edge, or (b) lengthen all ticks in the
  column to the widest card (choose (a) unless ≥ half the rows have cards).
- If the card is wider than the slack, stack it **above the child pill** on the
  same tick (card label over the line, like a label on a metro-map segment).
- A card that applies to all children is hoisted onto the block's incoming edge
  (§2).

### 3.5 Children that have their own subtrees

- **Order children: leaves first, subtrees last** (within that, by downstream
  size or by a domain order). The spine then ends at the last child, so no bus
  ever runs past unrelated siblings, and the sub-block at the end can extend
  freely downward/outward.
- **Inline (nest)** a child's sub-block when it is small: `≤ ~6` nodes and its
  chosen variant fits within the parent column width + one indent. It is laid
  out recursively as its own block, with its entry port attached to the
  parent's tick, indented one step (outline style).
- **Grouping-node children become trays inline**: `Khoa sweets` is a tray that
  sits in the parent's column at the tray's header row.
- **Promote** a sub-block that is large (more than ~6 nodes, or deeper than 2
  levels) to a sibling block in the global packing: the parent shows the child
  pill with an outgoing stub toward it, and the packer places that block
  adjacent in the growth direction. This keeps every block small enough that
  its variant menu stays meaningful.
- Never let a nested sub-block's spine share a line with the parent spine.
  Each spine is one block; nested spines are offset by the indent.

### 3.6 Recursion and composition

Blocks compose bottom-up:

1. Lay out leaves (fixed sizes).
2. For each node from deepest up, compute its block's variant menu from its
   children's chosen-or-candidate sizes. To keep it tractable, give each child
   sub-block only its 2–3 best variants (Pareto-front on `w`, `h`) as inputs.
3. Keep, per block, the Pareto front of `(w, h)` with score; prune to ≤ 8.
4. At the level where blocks become "promoted" units, hand the menus to the
   global packer, which picks one variant per block to fill its wedge.

---

## 4. Mockups of the Khoa example

Legend: `[Pill]` = product pill (photo + name). `{CARD}` = process card.
`┃` thick spine, `│` thin spine, `━`/`─` ticks. Flow is outward to the
right/down (centre of the map is to the upper right, where Milk is).

### A. Comb spine with an inline tray for the grouping node (recommended)

```
{🔥 HEAT}━━━━━━━━━━━━━━━━━┓
                     [Khoa]┃
                           ┃
         ┌─ Khoa sweets ───┨───────────────────┐
         │ [Mathura peda] [Dharwad peda]       │
         │ [Peda]         [Gulisua]            │
         │ [Barfi]        [Gulab jamun]        │
         │                [Kheersha]           │
         └─────────────────────────────────────┘
                           ┃
            [Palkova]━━━━━━┫
   [Pastillas de leche]━━━━┫
     [So]━{🔥 BOIL DOWN}━━━┛
```

Better as drawn with the spine on the inner (centre-facing) side and children
hanging outward. Mirrored for a left-half block:

```
  [Khoa]━━━━━━━━━━━━━━━━━━━━━━━━━━{🔥 HEAT}━━ (from Milk)
    ┃
    ┣━┯━ Khoa sweets ━━━━━━━━━━━━━━━━━━━━━━┓
    ┃ │ [Mathura peda]   [Dharwad peda]    │
    ┃ │ [Peda]           [Gulisua]         │
    ┃ │ [Barfi]          [Gulab jamun]     │
    ┃ │                  [Kheersha]        │
    ┃ └────────────────────────────────────┘
    ┣━ [Palkova]
    ┣━ [Pastillas de leche]
    ┗━ {🔥 BOIL DOWN} ━ [So]
```

- One spine, four ticks, zero bends per leaf; one rounded corner (at Khoa).
- `Khoa sweets` is the tray's title, not a pill; seven sweets sit in a 2×4
  grid, column-major, no edges. The tray's left edge touches the spine at its
  header row — the tick *is* the header rule.
- Spine tapers: thickest above the tray (it carries the 7 sweets), thin after.
- Process card sits on the last tick; `So` is last so the longer row hangs
  out at the bottom, nothing below it.
- Footprint ≈ 9 rows × ~2.2 pill widths. The current drawing uses ~11 rows ×
  ~2.5 pill widths plus a bus running further down.

### B. Pure tray nesting (no edges inside Khoa at all except the process)

```
 ┌─ [Khoa] ──────────────────────────────── ◀━{🔥 HEAT}━━ Milk
 │ ┌─ Khoa sweets ──────────────────────┐
 │ │ [Mathura peda]   [Dharwad peda]    │
 │ │ [Peda]           [Gulisua]         │
 │ │ [Barfi]          [Gulab jamun]     │
 │ │                  [Kheersha]        │
 │ └────────────────────────────────────┘
 │ [Palkova]          [Pastillas de leche]
 │ {🔥 BOIL DOWN} ━ [So]
 └──────────────────────────────────────────
```

- Most compact (≈ 8 rows × 2 widths) and calmest at overview zoom.
- Loses "Palkova is *made from* Khoa" vs "Peda is *a kind of* Khoa sweet":
  both read as membership. Fine for a map where every edge means "made from",
  weaker if the distinction matters. Deep nesting (3+ trays) gets boxy fast;
  limit to 2 levels of tray, then promote.

### C. Bracket (horizontal growth, entry from the side)

```
                       ┌ [Mathura peda]
                       │ [Peda]
                       │ [Barfi]
          Khoa sweets ─┤ [Dharwad peda]
         ╱             │ [Gulisua]
        ╱              │ [Gulab jamun]
[Khoa]─┤               └ [Kheersha]
  ▲     ╲─ [Palkova]
  │     ╲─ [Pastillas de leche]
{HEAT}   ╲─{🔥 BOIL DOWN}─[So]
```

- Classic genealogy / taxonomy bracket; reads left→right like a sentence.
- One bracket per set is very economical, but it is wide (3 columns of text)
  and tall (7 rows for the sweets alone); in a radial map it suits blocks on
  the horizontal axis (east/west), poorly on north/south.

### D. Double comb, two aligned columns (for when the slot is wide)

```
                 [Khoa] ◀━{🔥 HEAT}━━
                    ┃
       Khoa sweets ━┫
 [Mathura peda] ━┳━━┃━━┳━ [Dharwad peda]
 [Peda]         ━┫  ┃  ┣━ [Gulisua]
 [Barfi]        ━┛  ┃  ┣━ [Gulab jamun]
                    ┃  ┗━ [Kheersha]
      [Palkova] ━━━━╋━━━━ [Pastillas de leche]
                    ┗━{🔥 BOIL DOWN}━ [So]
```

- This is what the current drawing is reaching for, done straight: rows
  aligned, a single spine, no loops. Still more ink than A or B, and two
  sub-spines for the sweets. Useful only when a block must be ~square.

### Ranking

1. **A — comb with inline tray.** Keeps the one distinction that matters
   (made-from = tick on a spine; kind-of = inside a tray), carries widths and
   process cards naturally, one spine per block, mirrors cleanly for a radial
   map, composes recursively. Best overall.
2. **B — pure trays.** Most compact and calmest; choose it as the
   *overview-zoom* variant or for blocks whose children are all membership.
   Loses edge semantics if used everywhere.
3. **C — bracket.** Elegant and classic, but widest; offer it as a variant for
   blocks whose growth direction is horizontal.
4. **D — double comb.** Only as the square-ish fallback variant; it is the
   current idea fixed, and still the busiest.

---

## 5. Spec: block layout algorithm

### Inputs

- `tree`: the subtree rooted at the block's parent; each node has
  `id`, `pillSize (w,h)`, `kind ∈ {product, group}`, optional
  `downstreamWeight`.
- Per edge: `kind ∈ {transform, transformNamed, member}` and optional
  `card {label, icon, size}`. Edges into `group` nodes' children are `member`.
- `orientation`: growth direction (`down`, `up`, `left`, `right`) and
  `mirror` (spine on inner side; derived from the block's angle in the map).
- `metrics`: `h` (pill height), gaps per §3.3, `maxInlineNodes` (6),
  `maxTrayDepth` (2), `maxVariants` (8).

### Preprocessing

1. Classify edges; turn `group` nodes into trays (header + members).
2. Hoist a card shared by all children onto the incoming edge.
3. Decide inline vs promote for each child subtree (§3.5). Promoted subtrees
   become their own blocks; here they are a pill with an outbound stub.
4. Order children: leaves, then trays, then inline sub-blocks, then card rows
   last within each group; stable domain order (or downstream weight desc)
   inside each group.

### Variant generation

For each block, generate candidates:

- `comb(k=1)`; `comb(k=2)` (aligned double comb); `tray(k)` for
  `k = 1..4`; `bracket` (only for horizontal growth); `row` (only N ≤ 3).
- Hybrid default: comb for transform children, inline tray for group children
  (mockup A). Generate the tray in `k = 1..3` inside the comb.
- For each inline sub-block, use its own Pareto-front variants (≤ 3) as
  options; take the cross product, but prune to the Pareto front of
  `(w, h)` after each child.
- Mirror and transpose per orientation (recomputing geometry; text never
  rotates).

### Geometry per variant (comb-1, the reference case)

- Parent pill at the entry corner. Spine: a vertical line from the parent's
  inner-bottom edge down to the last child's row centre.
- Row `i` at `y_i = y_{i-1} + rowHeight_{i-1} + gap`; `rowHeight` is the
  pill height, or the tray/sub-block height.
- Child left edge at `spineX + tickLen (+ cardWidth + 2·cardGap if card)`.
- Tick: horizontal segment from spine to child (or to card, then card to
  child), at the child's vertical centre (trays: at the header band).
- Spine width per segment: `f(sum of downstreamWeight of children below)`,
  clamped `[0.08h, 0.35h]`.

### Scoring (lower is better)

```
score = a·area
      + b·|log(aspect / slotAspect)|
      + c·spineLength / h
      + d·bends
      + e·(1 − fillRatio)            # bbox area vs sum of node areas
      + f·misalignedEdges            # children not sharing a left edge
      + g·orderBreaks                # reading order not top→bottom per column
      + p·(variant == row or square fallback)
```

Start with `a` dominant for the global density goal and `b` set by the packer
per slot; `c` penalises long buses; `d` should make any per-leaf bend
expensive (the wiggles); `f`/`g` keep it calm.

### Output

```
Block {
  bbox: {w, h},
  outline: [polygon] (staircase, optional),
  entry: {side, x, y},
  nodes: [{id, x, y, w, h, role: pill|trayHeader|tray}],
  cards: [{edgeId, x, y, w, h}],
  edges: [{id, kind, points: [p0, p1, ...], width}],   # orthogonal polylines, ≤ 2 bends
  score, variantName
}
```

Edges are orthogonal polylines with at most one rounded corner (spine leaving
the parent) and square T junctions at ticks. `member` edges produce no
geometry. The global packer translates blocks and joins its entry port to the
parent block's outbound stub with one edge (≤ 2 bends).

### Global packing notes (for the ~1000-node circle)

- Treat each top-level branch of Milk as a wedge; inside a wedge, blocks
  are placed outward along the radius in rings, each block choosing the
  variant whose aspect best fits the arc segment it is given (tall near the
  centre where arcs are short, wider at the rim).
- Pack blocks with a skyline/strip packer per wedge using the staircase
  outlines, with inter-block margin ≥ `0.8h`.
- Never route an edge through another block; the variant menu exists so the
  packer can give each block a shape that touches its parent's stub.

---

## Appendix: graph-drawing prior art for the implementer

These come from a research pass, some from search snippets only.

**Per-subtree placers (closest analogue to the block-variant idea).** yFiles
tree layout assigns each subtree its own *node placer*
(https://docs.yworks.com/yfiles-html/dguide/tree_layouts/, demo at
https://www.yworks.com/demos/layout-features/tree-node-placers/):
- `LeftRightNodePlacer` is the double comb.
- `GridNodePlacer` is the tray.
- `BusNodePlacer` is the sibling bar.
- `CompactNodePlacer` and `AspectRatioNodePlacer` steer a subtree's shape
  toward a target aspect ratio.
- Placers can be rotated.

**Bottom-up boxes.** ELK has two relevant pieces:
- *Top-down layout* lays out each child first and lets the parent pack it as a
  fixed box (https://eclipse.dev/elk/reference/options/org-eclipse-elk-topdownLayout.html,
  paper at https://arxiv.org/pdf/2312.07319).
- *Rectpacking* does strip packing to a target aspect ratio, then fills
  whitespace (https://eclipse.dev/elk/reference/algorithms/org-eclipse-elk-rectpacking.html,
  https://eclipse.dev/elk/blog/posts/2022/22-08-31-rectpacking.html).

**Variable-size tidy trees.** van der Ploeg, "Drawing non-layered tidy trees in
linear time" (https://ir.cwi.nl/pub/21856) is the contour method for
different-sized nodes. It is implemented in d3-flextree
(https://github.com/Klortho/d3-flextree). It is useful if a block ever needs
true tree placement beyond comb and tray.

**h-v drawings.** Each subtree is placed either right of or below its sibling,
which yields a small menu of area/aspect trade-offs per subtree. That is the
same shape as the Pareto variant menu here.
- Crescenzi & Penna: https://link.springer.com/doi/10.1007/3-540-63938-1_82
- Garg & Rusu, on prescribed aspect ratio:
  https://jgaa.info/index.php/jgaa/article/download/paper86/2875
- Survey, the GD Handbook trees chapter:
  https://cs.brown.edu/people/rtamassi/gdhandbook/chapters/trees.pdf

**Polyomino packing.** Freivalds, Dogrusoz & Kikusts (GD 2001), as used in
Graphviz `pack` (https://repository.bilkent.edu.tr/items/0330e253-0c96-4a6a-b24a-59c6bfdbaf37/full).
It rasterises irregular components so they nest into each other's notches.
This is the upgrade path from rectangular to staircase outlines.

**Width-capped org charts.** Plumsail's "compact" layout stacks lower levels to
cap total width
(https://plumsail.com/docs/orgchart/v1.x/configuration-wizard/layout-chart.html).
This supports the rule that leaf-heavy blocks collapse into tall columns first
when space is tight.
