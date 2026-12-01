# AAPM Design System — program design

Date: 2026-11-20 · Status: draft for review · Owner: AAPM UI

## 1. Intent

**What the user asked for**

- A complete design system at the level of commercial UI kits (HeroUI, Minimal UI).
- It covers every component an ERP or operational app needs, including native mobile.
- Every AAPM tech stack is compatible; a separate repository is fine.
- It is **identical** across stacks, in look and in motion.

**Decisions taken in brainstorming**

| Topic                   | Decision                                                                 |
| ----------------------- | ------------------------------------------------------------------------ |
| Purpose                 | Internal AAPM apps first, structured so it can be sold later             |
| Native mobile           | Real React Native components driven by the same class recipes as the web |
| Full component packages | Vue 3, React, React Native, Bootstrap/PHP view partials                  |
| Proof of "identical"    | Automated parity tests are the release gate                              |
| Architecture            | Recipe-first monorepo (approach A)                                       |

**Assumptions (correct them in review)**

- Brand source stays AAPM_Ecosystem `docs/design-system/brand` (green #318139, orange #D4451A, Inter + Outfit,
  monochrome canvas), synced as today.
- Component anatomy follows shadcn (the vocabulary this template, shadcn/ui React and react-native-reusables share).
- Target consumers: this template, ERP V2 (Laravel + Vue), aapm_prod (CodeIgniter 4 + Bootstrap 5.3),
  farm.aapm.co.id web (Next.js 16) and mobile (Expo / RN 0.86), aapm-operations (Next.js 16), academy (React 18).

**Success criteria**

1. One component definition per component; no stack keeps its own copy of colours, sizes or timings.
2. Every released component passes the parity gate (section 7) in every stack it ships for.
3. An AAPM app can be built from the kit alone: shell, navigation, forms, tables, documents, approvals,
   dashboards, states, mobile patterns.
4. Docs show each component in every stack, from the same story.

## 2. Architecture

New monorepo **`aapm-design-system`** at `D:/SA/aapm-design-system` (beside the other AAPM apps; GitHub
`AAPM-Development/aapm-design-system` once it exists). pnpm workspaces + Turborepo, TypeScript, Changesets,
license `UNLICENSED` for now (section 9).

```
packages/
  tokens/      @aapm/tokens     DTCG JSON source → CSS vars, JS/TS, SCSS, TW3 preset, TW4 theme, RN theme
  recipes/     @aapm/recipes    per component: anatomy, variants, state contract, a11y notes (no framework)
  motion/      @aapm/motion     keyframes, curves, durations as data + the DOM runtime modules
  icons/       @aapm/icons      Lucide registry, farm icons, action-icon motion
  css/         @aapm/css        compiled [data-slot] CSS, Bootstrap twins + bridge, fonts
  ui-vue/      @aapm/ui-vue     reka-ui + recipes
  ui-react/    @aapm/ui-react   Radix + recipes
  ui-native/   @aapm/ui-native  React Native + Uniwind + Reanimated + @rn-primitives + recipes
  ui-php/      aapm/ui-php      Composer: CodeIgniter 4 View Cells + Laravel Blade components
apps/
  docs/        Astro Starlight; every component page renders the same story per stack (Vue and React islands,
               CSS/PHP as static HTML, RN through react-native-web)
  parity/      the parity harness (section 7)
  playground-native/  Expo app rendering every native story
```

Dependency direction: `tokens → recipes, motion → css, ui-* → apps`. Nothing points back.

**What moves in from this template** (built and tested on 2026-11-20, `packages/aapm-theme` + `scripts/`):
the token resolver (oklch/color-mix → hex), the token build (CSS, JS, JSON, SCSS, TW3/TW4), the `[data-slot]`
CSS compiler, the motion runtime and blur filters, the Bootstrap bridge, the status pages. The compiler switches
its input from parsing `.vue` files to reading `@aapm/recipes`.

## 3. The recipe contract (single source)

Each component is one folder in `@aapm/recipes`:

Shape of a recipe (excerpt; the class strings are the full shadcn strings in the real file):

```text
// packages/recipes/src/button/button.recipe.ts
export const button = recipe({
  name: 'button',
  slots: { root: 'button', icon: 'button-icon' },          // slot → data-slot value
  base: { root: 'inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium …' },
  variants: {
    variant: { default: { root: 'bg-primary text-primary-foreground hover:bg-primary/90' }, outline: {…}, … },
    size: { default: { root: 'h-9 px-4 py-2' }, sm: {…}, lg: {…}, icon: {…} },
  },
  defaults: { variant: 'default', size: 'default' },
  states: ['disabled', 'loading', 'aria-invalid'],          // attributes every renderer must emit
  native: { root: { hover: false } },                       // platform notes, see below
  a11y: { role: 'button', keyboard: ['Enter', 'Space'] },
})
```

- Built on **tailwind-variants** (slots, compound variants), so the same function returns class strings in Vue,
  React, React Native (Uniwind reads Tailwind classes) and the CSS compiler.
- **DOM contract:** every rendered part carries `data-slot`, and every stateful part carries `data-state`
  (`open|closed`, `checked|unchecked`, `active|inactive`) plus `data-variant`/`data-size`, with the same names in
  every stack. The CSS package, the motion runtime, the Bootstrap bridge and the parity harness all key on it.
- **Platform split:** a class that a platform cannot express (hover, grid, `::before` on native) lives in a
  `web` or `native` override of the recipe, never in a renderer. The parity gate measures what both platforms
  share (section 7).
- **Behaviour** comes from headless libraries with the same state model: reka-ui (Vue), Radix (React),
  @rn-primitives (RN, Radix's API for native). The renderer is a thin binding: props → recipe → markup.

## 4. Motion

`@aapm/motion` describes every animation as data:

```text
export const menuIn = { keyframes: [...], duration: 200, easing: 'emphasis', origin: 'side' }
```

- **Web:** the data compiles to the same `@keyframes` and `data-state` rules the Vue template uses today
  (`aapm-pop-in`, `aapm-menu-in`, `aapm-fade-up`, …).
- **DOM runtime:** the attribute-driven modules move in unchanged (tab indicator, menu pill and cascade, smooth
  caret, field shake, radio cards, slider, calendar, layout stability, action icons, count-up, reveal). Vue,
  React and Bootstrap pages share them.
- **Native:** the same data becomes Reanimated entering/exiting presets and `withTiming(…, Easing.bezier(…))`.
- Curves and durations come from tokens only. Every motion respects reduced motion on every platform.

## 5. Component catalogue

Delivered in tiers; each tier is its own sub-project (section 8).

**Tier 1 — primitives (~64, the shadcn set this template already carries):**

- Actions: button, button group, toggle, toggle group.
- Inputs: input, textarea, select, native select, combobox, number field, input OTP / PIN, checkbox, radio
  group, switch, slider, tags input, date and range calendar.
- Form structure: field, form, label.
- Overlays and menus: dialog, alert dialog, sheet, drawer, popover, hover card, tooltip, dropdown menu, context
  menu, menubar, command.
- Navigation: tabs, navigation menu, breadcrumb, pagination, sidebar, stepper.
- Display: card, item, avatar, badge, kbd, separator, skeleton, spinner, progress, scroll area, resizable,
  carousel, accordion, collapsible, empty, alert, sonner (toast), table, chart, aspect ratio, bubble, message.

**Tier 2 — ERP and operations patterns** (from `src/components/aapm/*`, the 2026-08 "AAPM ERP Design System"
bundle and the ERP V2 specs):

- Data: data table (faceted filters, column visibility, bulk actions, server pagination, virtualisation,
  sticky first column), key–value list, entity 360, related objects, revision diff.
- Documents and lifecycle: document header, status chip and tones, approval timeline and delegation,
  decision / correction / readiness forms, reasoned action, blocker list, audit drawer, activity feed,
  progress log.
- Money and stock: journal preview, impact preview, stock movement, receipt line editor, IDR number and
  currency field, period picker.
- States: state view (empty, error, loading, partial, offline), freshness, submit preview, session centre,
  feature gate, status pages.
- Shell: app shell, sidebar, page header, route tabs, section nav, context switcher and banner, scope picker,
  notification panel, profile menu, density control, command palette, unsaved-changes guard.
- Data viz: sparkline, bar list, bullet, diverging bars, donut, heatmap, radial gauge, segmented bar, small
  multiples, trend delta, KPI tile.

**Tier 3 — mobile patterns:** bottom tab bar, large-title header, list row with swipe actions,
pull-to-refresh, action sheet, bottom sheet form, offline and sync banner, scan entry, safe-area shell.

Every component ships with: recipe, stories (all variants and states), docs page, parity test, a11y notes and
the stacks it supports (a component that cannot exist on a platform, e.g. a hover card on native, says so).

## 6. Per-stack delivery

| Stack                              | Package                                                          | How an app uses it                                                                                                     |
| ---------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Vue 3 (template, ERP V2)           | `@aapm/ui-vue` + `@aapm/css/tailwind`                            | components; Tailwind 4 theme                                                                                           |
| React 18/19, Next.js               | `@aapm/ui-react` + `@aapm/css/tailwind` (TW3 preset for academy) | components; RSC-safe leaves                                                                                            |
| React Native / Expo                | `@aapm/ui-native` + `@aapm/tokens/native`                        | components; Uniwind theme                                                                                              |
| CodeIgniter 4 / Blade / plain HTML | `aapm/ui-php` + `@aapm/css/bootstrap` + `aapm-motion.js`         | View Cells / Blade components emitting the contract markup; existing Bootstrap markup keeps working through the bridge |
| Capacitor, static pages            | `@aapm/css` + `aapm-motion.js`                                   | contract markup                                                                                                        |
| Figma / design tools               | `@aapm/tokens/json` (DTCG)                                       | Tokens Studio; component library later                                                                                 |

## 7. Parity gate ("identical", automated)

`apps/parity` renders each story in every web stack and compares them in Chrome (Playwright,
`channel: 'chrome'`, light and dark, 375 and 1280 px):

1. **Computed style:** box size, padding, margin, gap, border width, radius, colours, font family, size, weight,
   line height and letter spacing of every `[data-slot]` part are equal (colours exact, lengths ±0.5 px).
2. **Screenshot:** pixel difference ≤ 0.1 % per story (pixelmatch, anti-aliasing ignored).
3. **Motion:** after each state change (open, close, check, activate, invalid), every part's
   `animation-name`, duration, delay, easing and `transition-*` are equal.
4. **Native:** the RN story's resolved style objects (Uniwind output) are equal to the web computed values for
   the shared properties; the Expo playground gets a device screenshot review per release.

Vue is the reference renderer; React, CSS/Bootstrap and PHP are compared against it. PHP stories are rendered to
static HTML by the `php` CLI (8.5 is installed) and served by the harness. A failing story blocks release of that
component.

## 8. Sub-projects and order

Each sub-project gets its own plan, executed and verified before the next starts.

| #   | Sub-project                          | Done when                                                                                                                                                                           |
| --- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Foundation**                       | repo, tokens, recipes contract, motion, css compiler, parity harness, and 4 pilot components (button, badge, input, dialog) passing parity in Vue, React, CSS/Bootstrap, PHP and RN |
| 2   | Tier 1 primitives                    | all ~64 primitives pass parity                                                                                                                                                      |
| 3   | Tier 2 ERP patterns                  | the patterns ship in Vue and React, CSS/PHP where they apply                                                                                                                        |
| 4   | Tier 3 mobile + farm mobile adoption | native patterns; farm mobile uses `@aapm/ui-native` for new screens                                                                                                                 |
| 5   | Docs site + Figma tokens             | every component documented with per-stack previews                                                                                                                                  |
| 6   | Adoption                             | this template, ERP V2 and aapm_prod consume the packages; `packages/aapm-theme` retires here                                                                                        |

**Sub-project 1 in detail (the first plan):**

- Scaffold the monorepo (pnpm, Turborepo, TS, ESLint, Vitest, Changesets).
- Move the tokens build in, with today's tests.
- Implement `recipe()` on tailwind-variants and write the 4 pilot recipes, migrated from this template's
  shadcn-vue classes.
- Move the motion runtime in, with the motion data for dialog open/close.
- Port the CSS compiler to read recipes.
- Write `ui-vue`, `ui-react`, `ui-native` and `ui-php` bindings for the pilots.
- Build the parity harness and make the pilots pass.

## 9. Productisation readiness (sell later)

- Package boundaries and names are final from day one; nothing app-specific (routes, stores, API) enters the
  repo.
- Licensing: `UNLICENSED` now. Third-party code keeps its licence notices (shadcn MIT, Radix/reka MIT, Inter and
  Outfit OFL-1.1 shipped with their licence files). A commercial licence can be added later without moving
  code.
- Docs are written for an outside reader (no internal URLs, no customer data in examples).

## 10. Risks

| Risk                                         | Mitigation                                                                                                                               |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Uniwind cannot express a web class           | `native` recipe override; parity compares shared properties only                                                                         |
| Uniwind output is hard to read outside Metro | sub-project 1 proves the native style read-out first; if it cannot run in Node, native parity runs in the Expo playground on an emulator |
| Radix and reka differ in DOM or state names  | the renderer maps to the contract; parity catches drift                                                                                  |
| Font rasterisation differs between stacks    | same font files, same browser in the harness; 0.1 % pixel tolerance                                                                      |
| Bootstrap's own CSS interferes               | contract twins + reset, measured by the same parity gate                                                                                 |
| Scope creep (100+ components)                | tiers; each tier is planned and shipped separately                                                                                       |

## 11. Out of scope for now

Svelte, Angular, Flutter, Windows/macOS native, a public marketing site, payments or licence keys.
