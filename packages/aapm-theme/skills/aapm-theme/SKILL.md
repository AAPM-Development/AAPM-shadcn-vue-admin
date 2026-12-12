---
name: aapm-theme
description: Use when building, restyling or reviewing any AAPM screen (ERP module, dashboard, Farm Monitoring, Vue template page, Laravel, Next.js, static page) or when adding a token or recipe to @aapm/theme. Covers where colours and type come from, metric and egg-type identity colours, the ERP recipes, wait states, and the layout guards every module must pass.
---

# AAPM theme

Read `packages/aapm-theme/AGENTS.md` once; this is its checklist.

## Before you write CSS

- [ ] Is there a recipe for it in `aapm-recipes.css`? Bumper `.aapm-bumper`, solid KPI `.aapm-kpi-solid[data-hue]`,
      egg identity (`--egg` on heads and cells, `.aapm-egg-heat` with `--heat`), sticky tables `.aapm-table-sticky`,
      rings in scroll boxes `.aapm-scroll-ring`, corner wait `.aapm-corner-wait`, tabs `.aapm-tabs`, active nav `.aapm-nav`.
      Use it.
- [ ] Every value is a token: `--primary`, `--card`, `--foreground`, `--muted-foreground`, `--border`, `--chart-1…5`,
      `--tone-<hue>-bg|fg|border|dot`, `--egg-tl-0xx`, `--radius`. No literal colours outside token files.
- [ ] A metric keeps one `--chart-N` on every screen. An egg type keeps its `--egg-tl-0xx` on every screen.
- [ ] A state goes business value → state → tone, and is never said by colour alone (label or icon too).

## While you build

- [ ] Canvas monochrome; colour only where it means something (metric, egg type, state, the primary action).
- [ ] Weights 400 / 500 / 600 (700 only for display figures). No tracked capitals. Numbers tabular, Indonesian format.
- [ ] Text children of flex/grid: `min-width: 0`; tracks `minmax(0, 1fr)`; long names `overflow-wrap: anywhere`.
- [ ] Tables: labelled scroll region, sticky head above rows, numbers end-aligned.
- [ ] Rings never removed; inside scroll boxes they draw inward.
- [ ] Motion only behind `prefers-reduced-motion: no-preference`; `transform` and `opacity` only.

## Wait states

- [ ] Any navigation that is not instant (modal page, page after "Add", form, filter, paging, menu) → corner wait at the bottom right.
- [ ] Splash only for a page still building its UI after 700ms (content area only).
- [ ] One region refreshing → overlay loader in that region.
- [ ] Never cover the sidebar or header; never a module-specific fullscreen loader.

## Before you hand back

- [ ] Light and dark; 320, 768, 1280, 1920 px; 200% zoom; keyboard only.
- [ ] No horizontal page scroll, no clipped text, rings or tooltips, no row painting over a sticky head.
- [ ] New shared colour or pattern? It went into the package (token or recipe), `node scripts/build-theme.mjs` ran,
      the package version was bumped, and consumers were told what to copy.
