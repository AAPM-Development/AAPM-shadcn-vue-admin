# AGENTS.md — @aapm/theme

Rules for anyone (people and coding agents) who builds or changes an AAPM screen with this package: the Vue template,
the CodeIgniter ERP (aapm_prod), Farm Monitoring, Laravel, Next.js, React Native and the static pages. Read this before
you style a new module; the skill in `skills/aapm-theme/SKILL.md` is the same rules as a step-by-step checklist.

## Where values come from

| You need                                                                                    | Use                                                                                                                       | Never                                                      |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| A colour, radius, shadow, font, spacing, motion value                                       | a token from `aapm-tokens.css` (`--primary`, `--card`, `--muted-foreground`, `--chart-1…5`, `--tone-<hue>-*`, `--radius`) | a hex, `rgb()` or `oklch()` literal in a page or component |
| The colour of a metric (eggs, HD, FCR, population, mortality, feed, sales)                  | the same `--chart-N` everywhere the metric appears                                                                        | a second colour for the same metric on another screen      |
| The colour of an egg type (TL-001…TL-027)                                                   | `--egg-tl-0xx` (short names `--egg-tb`, `--egg-bj`, `--egg-kc`, `--egg-ks`, `--egg-spr`; groups `--egg-group-*`)          | a per-page palette for egg types                           |
| A status (approved, pending, overdue…)                                                      | business value → state → tone (`--tone-<hue>-bg/fg/border/dot`), see `docs/design-system/README.md` § Status semantics    | status said by colour alone                                |
| An ERP pattern (bumper, solid KPI, heat table, sticky table, corner wait, tabs, active nav) | a recipe class from `aapm-recipes.css`                                                                                    | a page-local copy of the pattern                           |

Add a value as a token first (Vue template: `src/assets/tokens/*.css`), then run `node scripts/build-theme.mjs`. Never edit
`dist/`; it is generated, and `node scripts/build-theme.mjs --check` fails CI when it is stale.

## The look

- The canvas stays monochrome (warm canvas, white cards, ink text). Colour carries meaning: a metric, an egg type, a
  state, the one primary action. Use it generously there — swatches, hairlines, icon ink, heat tints, solid KPI fields —
  and nowhere else.
- Solid colour fields (KPI cards, the bumper) carry white ink at ≥ 4.5:1; the recipe mixes the hue with black to get there.
  Don't lighten them.
- White cards may still use colour in their icon, figure and small labels (the metric's or egg type's colour), never as
  large tinted backgrounds.
- Type: Inter for UI, Outfit for display figures. Weights: 400 body, 500 labels and controls, 600 headings and the
  current item, 700 only for display figures. No tracked capitals, no italic accents in headings.
- Numbers use `font-variant-numeric: tabular-nums` and Indonesian format: `1.000.000,00`, `Rp 1.250.000`.

## Wait states

| What is happening                                                                                                          | Show                                                                                                                                                  |
| -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Any navigation that is not instant: a modal's page, the page after "Add", a form sent, a filter, paging, another menu item | the corner wait: a small card at the bottom right with the orbit icon (28px) and "Memuat..."; it is carried to the next page until that page is ready |
| A page that is still building its UI after 1s                                                                              | the splash (Cloud ERP horizontal lockup) over the content area only, in place of the corner wait                                                      |
| One region refreshing (a table, a chart, a modal body)                                                                     | the region overlay loader (orbit icon 48px) inside that region                                                                                        |
| A button's own action                                                                                                      | the button keeps its size and shows its own spinner                                                                                                   |

Loaders never cover the sidebar or the header. In the ERP all of this is wired by `aapm-ds.js` and `aapm-wait.js`
(`AapmWait.splash`, `AapmWait.corner`, `AapmWait.overlay`); a module does not add its own fullscreen loader.

## Layout and interaction guards

- Flex and grid children with text: `min-width: 0`; tracks `minmax(0, 1fr)`; long names `overflow-wrap: anywhere`.
- No fixed heights on content; cards are flex columns with the footer at `margin-top: auto`.
- Tables live in a labelled scroll region; heads, foots and the first column are sticky through `.aapm-table-sticky`
  (rows never paint over the head).
- Focus rings are never removed; inside a scroll box they draw inward (`.aapm-scroll-ring`, built in for
  `.table-responsive`), so hover and focus rings are never clipped.
- Every animation sits behind `prefers-reduced-motion: no-preference`; every recipe has a `forced-colors` fallback.
- Targets ≥ 24px (44px for primary touch actions); dropdowns and popovers use fixed positioning so a scroll box can't clip them.

## Adding a module

1. Build the screen from the shared shell, cards, tables and forms; reach for a recipe before writing CSS.
2. Put the module's own CSS in its own file (ERP: `public/assets/css/modules/<module>/`), using tokens only.
3. A colour the module needs that means something everywhere (a new product type, a new metric) becomes a token here, not
   a local variable.
4. Check light and dark, 320 / 768 / 1280 / 1920 px, keyboard only, and 200% zoom before you call it done.

## Changing the package

1. Edit the source (`src/assets/tokens/*.css` for tokens, `packages/aapm-theme/src/*.css` for base, layout, Bootstrap and
   recipes), never `dist/`.
   Movement: `src/motion-words/motion.json` and `kit.json`; the native kits in `src/native/<platform>/` read both. The
   ribbon is the exception: a change in `ribbon.ts` goes by hand into every kit that draws it.
2. `node scripts/build-theme.mjs`, then `pnpm build` and `pnpm lint:fix` at the repo root.
3. Bump `version` in `packages/aapm-theme/package.json` (minor for new tokens or recipes, major for a renamed or removed one)
   and say in the commit what consumers must change.
4. Consumers copy the new `dist/` files they use (the ERP keeps its copy in `public/assets/aapm/`, with `VERSION.txt`).
