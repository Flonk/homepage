---
name: viz-designer
description: Design, fix or check a deck viz (the interactive figure above a slide) at every size tier. Use when building or restyling a viz, when a viz looks wrong on a phone or at some window size, or when asked to check vizzes at all breakpoints. Covers the tier queries, the edge presets, the _ds gallery and the one-screenshot sheet (`npm run viz:sheet`).
---

# Viz designer

Every deck viz has to work at every size tier. Make the design fit the system; don't add new breakpoints.

## Tiers

A viz responds only to `@container viz` queries, written in this order (`npm run check:viz` enforces it):

1. base: **regular**
2. `(aspect-ratio < 1)`: **regular tall**
3. `(width <= 30rem)`: **compact**
4. `(width <= 30rem) and (aspect-ratio < 1)`: **compact tall**
5. `((aspect-ratio >= 3/2) and (height < 15rem)) or style(--fit: ultrawide)` / `(aspect-ratio <= 1/3) or style(--fit: ultratall)`: **ultrawide / ultratall**

- Compact overrides tall. A missing tier falls back to the one before it.
- The queries measure the **content box** of `.deck-viz`, which sits inside `--frame` (4px) of padding. So a 489px box is 481px inside, which is regular. A Pixel 9 Pro box is 494×455, just past the cut.
- If the viz spills its box, DeckViz sets `--fit: ultrawide|ultratall`. That's a safety net, not a design. A fallback in a near-square box means the regular or compact layout is broken.
- Spill, fit and tier logic lives in `src/lib/vizFit.ts`. DeckViz, `_ds` and the sheet all use it, so don't reimplement it.
- Presets are in `src/lib/vizSizes.ts`. `box(w, h)` turns content size into box size. The content zone is 1000px (`--viz-content`); edge-pinned controls use `var(--viz-inset)`.

## Presets

Each tier has its main preset plus edge presets at its boundaries:

- **regular**: 1400×400; 1px past compact (489×489); at ultrawide (1400×248)
- **compact**: 382×367; at regular (488×488); small phone (280×280); at ultrawide (488×248)
- **regular tall**: 560×860; 1px past compact (489×490); at ultratall (489×1450)
- **compact tall**: 300×460; at regular (488×489); at ultratall (288×847)
- **ultrawide** 1000×200 and **ultratall** 180×560. These may be non-interactive: drop the controls and let the viz animate itself.

A layout usually breaks at an edge, not in the middle. Always check the edges.

## Looking at a viz: the sheet

```sh
npm run viz:sheet -- 2.1.3                         # every preset, one screenshot
npm run viz:sheet -- 2.1.3 494x455,520x455         # only these box sizes
npm run viz:sheet -- 2.1.3 --scale 0.5 --out /path/shot.png
```

- It renders `/blog/<series>/_ds/sheet#<go>` in a headless claude-chrome it starts itself and keeps around (DevTools port 9334, profile in the OS tmp dir, `--max-active-webgl-contexts=256`). It saves one PNG in about 4s. Headless matters: a visible window on another workspace gets throttled, which freezes CSS transitions and IntersectionObserver vizzes, and its WebGL contexts are shared with every other tab.
- `--settle <ms>` waits longer before the shot (default 1200) for slow entrance animations.
- It prints each broken box and its verdict: `did not fit, fell back to …`, `… and still spills`, or `spills its box`. Broken boxes are outlined red. Each caption shows box → inside size → the tier that applied.
- `<go>` is `<part>.<card>` as in the `_ds` tree. The card number starts at 1; the deck URL hash (`#3`) starts at 0, so `#3` is card 4.
- It needs the dev server (`npx astro dev`; skip `npm run dev`, its graph prebuild is slow) only. Don't drive the Claude in Chrome extension for this: it attaches to the user's own Chrome.
- Look at the PNG with Read. Use one sheet per change. Never screenshot each size one by one, and never sweep hundreds of sizes.
- The spill check (`src/lib/vizFit.ts`, also behind DeckViz's ultra fallback) skips hidden and fully transparent elements. Mark an element that bleeds past the box on purpose with `data-viz-bleed`.
- If a bug shows up between presets, pass its exact sizes to the sheet. If it's a whole new class of box, add an edge preset to `VIZ_SIZES`/`VIZ_ROWS`.

`/blog/<series>/_ds` is the interactive gallery: a slide tree, every preset, dashed outlines for edges, red flags for spills, "fold same layouts" (never folds edges or ultras), and a free "resize" box with a live tier readout. Only series with `designSystem: true` in series.json have one; only the colour series is migrated.

## Workflow

1. Reproduce: `npm run viz:sheet -- <go>`, with the reported size if there is one.
2. Fix the viz's CSS using only the allowed queries. Compact tiers re-compose the regular layout: overlap is fine, and so are compact controls (merged labels, vertical sliders, fewer words). Controls that take a third of the box are a smell. Don't just shrink or stack.
3. `npm run check:viz`, then the sheet again: no red boxes, and the captions show the intended tiers.
4. For a phone-only problem (flicker, GPU, touch), go to the real phone over adb. Desktop emulation doesn't reproduce those.

## House rules for viz shapes and controls

- Shapes are flat fills with a 1px edge 20% lighter (FLB). No gradients or sphere shading unless asked.
- Every slider (VizTrack) gets an FLB edge 20% lighter and `--radius-small`. Copy an existing slider and share components.
- Toggles in a viz animate themselves on a timer.
- No code comments. Keep to what was asked: offer extras, don't build them.
