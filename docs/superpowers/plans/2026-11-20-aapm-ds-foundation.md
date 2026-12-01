# AAPM Design System — Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create the `aapm-design-system` monorepo with tokens, the recipe contract, motion, the compiled CSS, and four pilot components (button, badge, input, dialog) that pass the parity gate in Vue, React, CSS/Bootstrap, PHP and React Native.

**Architecture:** One framework-free recipe per component (tailwind-variants slots + the `data-slot`/`data-state` contract) feeds thin renderers per stack and the CSS compiler. A Playwright harness renders the same stories per stack and compares computed styles, screenshots and motion against the Vue renderer. Code built on 2026-11-20 in this template (`scripts/theme-values.mjs`, `scripts/build-theme.mjs`, `scripts/build-ui.mjs`, `packages/aapm-theme/src/**`, `src/plugins/motion/**`, `src/components/aapm/motion/**`) moves into the new packages.

**Tech Stack:** pnpm 11 workspaces, Turborepo, TypeScript, Vitest, tailwind-variants, Tailwind CSS 4 (`@tailwindcss/node`), Vue 3 + reka-ui, React 19 + Radix, React Native 0.86 / Expo 57 + Uniwind + @rn-primitives + Reanimated, PHP 8.5 (CodeIgniter 4 View Cells, Laravel Blade), Playwright (`channel: 'chrome'`), pixelmatch.

**Spec:** `docs/superpowers/specs/2026-11-20-aapm-design-system-design.md` (sections 2–4, 6, 7, 8 row 1).

## Global Constraints

- Repo root `D:/SA/aapm-design-system`, default branch `main`; every task commits there. This template is not changed by this plan.
- Node `>=22.15`, `packageManager: pnpm@11.28.8`, `pnpm-workspace.yaml` keeps `minimumReleaseAge: 1440` and `trustPolicy: no-downgrade` (as in the template).
- Package names exactly: `@aapm/tokens`, `@aapm/recipes`, `@aapm/motion`, `@aapm/css`, `@aapm/ui-vue`, `@aapm/ui-react`, `@aapm/ui-native`, Composer `aapm/ui-php`; apps `apps/parity`, `apps/playground-native`.
- License `UNLICENSED` in every package; Inter and Outfit ship with their OFL-1.1 licence files.
- Dependency direction `tokens → recipes, motion → css → ui-*/apps`; no package imports a later one.
- DOM contract names are identical in every stack: `data-slot`, `data-state`, `data-variant`, `data-size`, `aria-invalid`.
- Peer ranges: `vue ^3.5`, `reka-ui ^2.9`, `react >=18.2 <20`, `react-native 0.86.x`, `expo ~57`.
- Parity: colours exact, lengths ±0.5 px, screenshot diff ≤ 0.1 % pixels, motion props equal; Chrome via Playwright `channel: 'chrome'`; viewports 375 and 1280; light and dark; Vue is the reference.
- All motion is gated by `prefers-reduced-motion: no-preference` (CSS) / `prefersReducedMotion()` (JS) / `ReduceMotion.System` (Reanimated).
- Brand and token values are copied verbatim from the template's `src/assets/tokens/*.css` (source of truth until a sync task in sub-project 6).

## Review Focus

1. A variant value the recipe does not know (`variant="success"` from Bootstrap, a typo) renders the base look without throwing, and `data-variant` carries the given value — test in Task 3.
2. A consumer class override (`class="h-12"` / `className="h-12"`) wins over the recipe's `h-9` in Vue and React, as `cn` does today — tests in Tasks 7 and 8.
3. Each dark switch (`.dark`, `[data-theme='dark']`, `[data-bs-theme='dark']`) gives the same computed colours — parity run in Task 10 covers all three.
4. With reduced motion, a dialog opens and closes completely (no element left mounted or `inert` page) in Vue, React and Bootstrap — parity run in Task 10 with `reducedMotion: 'reduce'`.
5. A focused control (`:focus-visible` via keyboard Tab) has the same ring in every stack — parity state `focus` in Task 10.

---

### Task 1: Monorepo scaffold

**Files:**

- Create: `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `tsconfig.base.json`, `eslint.config.mjs`, `vitest.workspace.ts`, `.gitignore`, `.changeset/config.json`, `README.md`, `packages/.gitkeep`, `apps/.gitkeep`
- Test: `scripts/__tests__/workspace.test.ts`

**Interfaces:**

- Produces: root scripts `build`, `test`, `lint`, `parity`, `verify` (= lint + test + build + parity) run through Turborepo; `tsconfig.base.json` (`strict`, `moduleResolution: bundler`, `target: es2022`) that every package extends.

- [ ] **Step 1:** `git init -b main` in `D:/SA/aapm-design-system`; write the root files. ESLint is `@antfu/eslint-config` (same as the template); `.gitignore` ignores `node_modules`, `dist` except `packages/*/dist` is _not_ committed (packages build in CI).
- [ ] **Step 2: Write the failing test** `workspace.test.ts`: reads `pnpm-workspace.yaml` and asserts `packages: ['packages/*', 'apps/*']`, `minimumReleaseAge: 1440`; reads root `package.json` and asserts `packageManager === 'pnpm@11.28.8'` and `scripts.verify` contains `parity`.
- [ ] **Step 3:** Run `pnpm install && pnpm test` → FAIL until files match, then PASS.
- [ ] **Step 4: Commit** `chore: scaffold aapm-design-system monorepo`.

### Task 2: `@aapm/tokens`

**Files:**

- Create: `packages/tokens/src/css/{brand.generated,primitives,semantic,components,tones}.css` (copied verbatim from the template's `src/assets/tokens/`), `packages/tokens/src/resolve.ts` (port of `scripts/theme-values.mjs`), `packages/tokens/src/build.ts` (token half of `scripts/build-theme.mjs`: tokens CSS, JS/TS, DTCG JSON, SCSS, TW3 preset, TW4 theme), `packages/tokens/src/native.ts`, `packages/tokens/package.json`
- Test: `packages/tokens/src/__tests__/{resolve,build,native}.test.ts`

**Interfaces:**

- Produces (dist): `tokens.css`, `tokens.mjs` exporting `aapm` and `aapmTheme(scheme)` (same shape as the template's `aapm-tokens.mjs`), `tokens.json` (DTCG), `_tokens.scss`, `tailwind-preset.cjs`, `tailwind.css` (TW4 `@theme` + dark variant `&:is(.dark *, [data-theme='dark'] *, [data-bs-theme='dark'] *)`).
- Produces (source): `resolveTokens(): { light: Record<string,string>, dark: Record<string,string> }` and `uniwindTheme(): { light: Record<string,string>, dark: Record<string,string> }` in `native.ts` (CSS-variable names → resolved hex, the format Uniwind's theme config takes).

- [ ] **Step 1: Write the failing tests** — port the template's `aapm-theme.test.ts` resolver and JS/JSON/SCSS cases (`toHex(parseColor('oklch(0.145 0 0)')) === '#0a0a0a'`, `aapm.colors.light.primary === '#318139'`, `aapm.radius` = `{ base: 8, control: 6, panel: 8, card: 12, shell: 16 }`, every tone fg ≥ 4.5:1 on its wash); add `uniwindTheme().dark['--primary'] === '#4cb563'`.
- [ ] **Step 2:** Run `pnpm --filter @aapm/tokens test` → FAIL.
- [ ] **Step 3:** Port the code (TypeScript, same behaviour); `build` script writes `dist/` with tsdown + the build function. Keep the contrast guard (build throws below 4.5:1).
- [ ] **Step 4:** Run tests and `pnpm --filter @aapm/tokens build` → PASS, `dist/` has the six files.
- [ ] **Step 5: Commit** `feat(tokens): AAPM tokens for CSS, JS, JSON, Sass, Tailwind 3/4 and Uniwind`.

### Task 3: `@aapm/recipes` core — `recipe()` and the contract

**Files:**

- Create: `packages/recipes/src/recipe.ts`, `packages/recipes/src/contract.ts`, `packages/recipes/src/index.ts`, `packages/recipes/package.json`
- Test: `packages/recipes/src/__tests__/recipe.test.ts`

**Interfaces:**

- Produces:
  ```text
  type Platform = 'web' | 'native'
  interface RecipeDef<S extends string, V extends Record<string, Record<string, Partial<Record<S, string>>>>> {
    name: string
    slots: Record<S, string>                       // slot key → data-slot value
    base: Partial<Record<S, string>>
    variants?: V
    defaults?: { [K in keyof V]?: keyof V[K] & string }
    compound?: Array<{ when: { [K in keyof V]?: keyof V[K] & string }, classes: Partial<Record<S, string>> }>
    platform?: Partial<Record<Platform, Partial<Record<S, string>>>>
    states?: string[]
    a11y?: { role?: string, keyboard?: string[] }
  }
  interface Recipe<S extends string, V> {
    name: string; slots: Record<S, string>; axes: string[]; defaults: Record<string, string>
    classes(props?: Partial<Record<keyof V, string>> & { class?: Partial<Record<S, string>> }, platform?: Platform): Record<S, string>
    attrs(props?: Partial<Record<keyof V, string>>): Record<S, Record<string, string>>
  }
  function recipe<S extends string, V extends …>(def: RecipeDef<S, V>): Recipe<S, V>
  function contract(recipes: Recipe<any, any>[]): ContractJson   // { [name]: { slots, axes: { [axis]: string[] }, defaults, states } }
  ```
- `classes()` uses tailwind-variants `tv({ slots, variants, defaultVariants, compoundVariants })` with tailwind-merge on, so a `class` override per slot wins like `cn`. `attrs()` returns `data-slot` for every slot and `data-<axis>` on the first slot (the root) for every axis, value = given or default.

- [ ] **Step 1: Write the failing tests** — with a two-slot test recipe:
  - `classes({ size: 'sm' }).root` contains the `sm` classes and not the default size classes;
  - `classes({ class: { root: 'h-12' } }).root` contains `h-12` and not `h-9`;
  - `classes({ variant: 'success' })` returns the base classes and does not throw; `attrs({ variant: 'success' }).root['data-variant'] === 'success'` (Review Focus 1);
  - `classes({}, 'native')` adds `platform.native` classes, `'web'` adds `platform.web`;
  - `attrs().icon` is `{ 'data-slot': 'button-icon' }` only;
  - `contract([r])` equals the expected JSON object.
- [ ] **Step 2:** Run `pnpm --filter @aapm/recipes test` → FAIL.
- [ ] **Step 3:** Implement `recipe.ts` and `contract.ts`.
- [ ] **Step 4:** Run tests → PASS.
- [ ] **Step 5: Commit** `feat(recipes): recipe() on tailwind-variants and the data-slot contract`.

### Task 4: Pilot recipes — button, badge, input, dialog

**Files:**

- Create: `packages/recipes/src/{button,badge,input,dialog}/*.recipe.ts`, `packages/recipes/scripts/contract.ts` (writes `dist/contract.json`)
- Test: `packages/recipes/src/__tests__/pilots.test.ts`, `packages/recipes/src/__tests__/golden/*.json`

**Interfaces:**

- Consumes: `recipe()` (Task 3).
- Produces: `button` (slots `root: 'button'`; axes `variant: default|destructive|outline|secondary|ghost|link`, `size: default|xs|sm|lg|icon|icon-xs|icon-sm|icon-lg`), `badge` (`root: 'badge'`; `variant: default|secondary|destructive|outline`), `input` (`root: 'input'`), `dialog` (slots `overlay: 'dialog-overlay'`, `content: 'dialog-content'`, `header: 'dialog-header'`, `footer: 'dialog-footer'`, `title: 'dialog-title'`, `description: 'dialog-description'`, `close: 'dialog-close'`); `dist/contract.json`.

- [ ] **Step 1:** Export the template's resolved class strings as golden files: in the template run `scripts/ui-slots.mjs` (`extractSlots` + `slotRules`) for `button`, `badge`, `input`, `dialog-*` and save each rule's `{ selector, classes }` to `golden/<name>.json`.
- [ ] **Step 2: Write the failing test** `pilots.test.ts`: for every golden rule, the matching recipe call returns exactly the golden class string (e.g. `button.classes({ variant: 'outline', size: 'sm' }).root === cn(golden.base, golden.variant.outline, golden.size.sm)`).
- [ ] **Step 3:** Run → FAIL.
- [ ] **Step 4:** Write the four recipes with the template's strings (base / variants / sizes from `buttonVariants`, `badgeVariants`; `Input.vue` and `Dialog*.vue` `cn()` strings).
- [ ] **Step 5:** Run tests and `pnpm --filter @aapm/recipes build` → PASS; `dist/contract.json` lists the four recipes.
- [ ] **Step 6: Commit** `feat(recipes): button, badge, input and dialog from the AAPM template`.

### Task 5: `@aapm/motion`

**Files:**

- Create: `packages/motion/src/runtime/**` (moved from the template: `plugins/motion/*.module.ts`, `setup.ts`, `components/aapm/motion/{motion-blur,easing,blur-filters}.ts`, `composables/use-smooth-caret.ts`, `lib/sound.ts`; `@/…` imports rewritten to relative; `import.meta.glob` in `setup.ts` replaced by an explicit module list), `packages/motion/src/data.ts`, `packages/motion/src/keyframes.ts`, `packages/motion/src/reanimated.ts`, `packages/motion/css/*.css` (template `src/assets/motion.css`, `motion/*.css`, `scrollbar.css`, `chart-theme.css`, `adaptive-density.css`, verbatim), `packages/motion/package.json`
- Test: `packages/motion/src/__tests__/{data,runtime}.test.ts` (+ the template's motion module tests, moved)

**Interfaces:**

- Produces: `MOTION: Record<'popIn'|'popOut'|'fadeIn'|'fadeOut', MotionDef>` with `interface MotionDef { name: string, keyframes: Array<{ offset: number, opacity?: number, transform?: string, filter?: string }>, duration: number, easing: 'out'|'emphasis'|'exit'|'overshoot', fill: 'backwards'|'both' }`; `toKeyframesCss(def: MotionDef): string`; `toReanimated(def: MotionDef): { entering|exiting: () => LayoutAnimation }` (filter frames dropped on native); `startMotion(): void` (= the template's `setupMotion`), `MOTION_MODULE_NAMES: string[]`, and the runtime exports used by `@aapm/css` (`shake`, `shakeField`, `focusFirstInvalid`, `enhanceMenu`, `cascadeMenu`, `placePill`, `blurFiltersMarkup`, `hideForEnter`, `enterWithMotionBlur`, `blurDecay`).
- `css/` is imported by `@aapm/css` as-is; only the four dialog keyframes are generated from data in this sub-project.

- [ ] **Step 1: Write the failing tests:**
  - `toKeyframesCss(MOTION.popIn)`, after whitespace normalisation, equals the `@keyframes aapm-pop-in` block of `css/motion.css`; the same for `aapm-pop-out`, `aapm-fade-in`, `aapm-fade-out`;
  - `MOTION.popIn.duration === 340 && MOTION.popIn.easing === 'emphasis'`, `MOTION.popOut.duration === 150 && easing 'exit'` (values of the template's dialog rules);
  - `MOTION_MODULE_NAMES` equals `['action-icons','calendar','caret','field-feedback','layout-stability','radio-cards','select-pill','slider','tabs']`;
  - the moved module tests pass unchanged.
- [ ] **Step 2:** Run `pnpm --filter @aapm/motion test` → FAIL.
- [ ] **Step 3:** Move the files, rewrite imports, implement `data.ts`, `keyframes.ts`, `reanimated.ts`. Add a check (`scripts/check-no-vue.ts`, run in `test`) that no file in `src/runtime` imports `vue` or uses an auto-import global.
- [ ] **Step 4:** Run tests → PASS.
- [ ] **Step 5: Commit** `feat(motion): AAPM motion data, keyframes, Reanimated presets and the DOM runtime`.

### Task 6: `@aapm/css`

**Files:**

- Create: `packages/css/src/compile.ts` (port of `scripts/build-ui.mjs`; input = recipes instead of `.vue` parsing), `packages/css/src/bootstrap-slots.ts` (moved table), `packages/css/src/bootstrap/{adapter.css,motion.css,triplets.ts}` (moved from `packages/aapm-theme/src/bootstrap*.css` + the triplet generator), `packages/css/src/base.css`, `packages/css/src/layout.css` (moved), `packages/css/src/runtime/{index,auto,bootstrap}.ts` (moved runtime entry + bridge), `packages/css/src/build.ts`, `packages/css/package.json`
- Test: `packages/css/src/__tests__/{compile,bootstrap,build}.test.ts`

**Interfaces:**

- Consumes: `@aapm/tokens` dist, `@aapm/recipes` pilots + `contract()`, `@aapm/motion` css + runtime.
- Produces (dist): `aapm.css` (fonts + tokens + base + layout + components + motion), `aapm-components.css`, `aapm-bootstrap.css` (+ Bootstrap twins, adapter, `bootstrapSelectors(motion)`, bootstrap motion), `aapm-tailwind.css` (TW4: core in `layer(base)`, components in `layer(components)`, motion unlayered, the app's `@utility` blocks), `aapm-motion.js` (IIFE, `window.AapmMotion`), `aapm-motion.mjs`, `aapm-motion.d.ts`, `fonts/*`.
- `compileRecipe(r: Recipe, bootstrap?: BootstrapSlot): string[]` — one `@apply` rule per slot × axis value, selector `[data-slot='x']` (+ `:not([data-axis])` for defaults) plus the Bootstrap twin selectors; `compileCss(recipes, opts): Promise<string>`.

- [ ] **Step 1: Write the failing tests:**
  - compiled `aapm-components.css` contains `[data-slot="button"], .btn, .page-link {` with `height: calc(var(--spacing) * 9)`;
  - `.btn-primary` resolves to `background-color: var(--primary)` and is not overridden by the base rule (no base declaration of `background-color` with higher specificity than the variant rule);
  - `aapm-motion.js` starts with `var AapmMotion=` and contains no `import` statement and no free `ref`/`watch`/`computed` identifier;
  - the build is deterministic (two builds produce byte-identical files);
  - the template's Bootstrap adapter cases (triplets, focus ring, `.row > * { min-width: 0; }`) pass.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Port and wire the build (Vite lib build for the runtime with `motion-v` → `framer-motion/dom` alias as in `build-ui.mjs`).
- [ ] **Step 4:** Run tests and build → PASS.
- [ ] **Step 5: Commit** `feat(css): compiled AAPM CSS, Bootstrap twins and bridge, motion runtime bundle`.

### Task 7: `@aapm/ui-vue` pilots

**Files:**

- Create: `packages/ui-vue/src/{button/Button.vue,badge/Badge.vue,input/Input.vue,dialog/{Dialog,DialogTrigger,DialogContent,DialogOverlay,DialogHeader,DialogFooter,DialogTitle,DialogDescription,DialogClose}.vue}`, `packages/ui-vue/src/index.ts`, `packages/ui-vue/vite.config.ts`, `packages/ui-vue/package.json`
- Test: `packages/ui-vue/src/__tests__/pilots.test.ts`

**Interfaces:**

- Consumes: pilot recipes (Task 4).
- Produces: components with the template's props (`variant`, `size`, `as`, `asChild`, `class`); every part renders `v-bind="recipe.attrs(props)[slot]"` and `:class="recipe.classes({ ...props, class: { [slot]: props.class } })[slot]"`. Dialog uses reka-ui `DialogRoot/Portal/Overlay/Content/Close` like the template. The close icon is Lucide `X` (`@lucide/vue`; React uses `lucide-react`, native `lucide-react-native`) until `@aapm/icons` lands in sub-project 2.

- [ ] **Step 1: Write the failing tests** (@vue/test-utils, happy-dom): `<Button variant="outline" size="sm">` renders `data-slot="button" data-variant="outline" data-size="sm"` and `class === button.classes({ variant:'outline', size:'sm' }).root`; `<Button class="h-12">` has `h-12` and not `h-9` (Review Focus 2); `<Input aria-invalid="true">` keeps `aria-invalid`; an open `<Dialog>` renders `[data-slot=dialog-content][data-state=open]` and `[data-slot=dialog-overlay]`.
- [ ] **Step 2:** Run `pnpm --filter @aapm/ui-vue test` → FAIL.
- [ ] **Step 3:** Implement the components.
- [ ] **Step 4:** Run tests and `build` → PASS.
- [ ] **Step 5: Commit** `feat(ui-vue): button, badge, input and dialog on recipes`.

### Task 8: `@aapm/ui-react` pilots

**Files:**

- Create: `packages/ui-react/src/{button,badge,input,dialog}.tsx`, `packages/ui-react/src/index.ts`, `packages/ui-react/package.json` (tsdown build, `"use client"` banner on dialog)
- Test: `packages/ui-react/src/__tests__/pilots.test.tsx`

**Interfaces:**

- Consumes: pilot recipes (Task 4).
- Produces: `Button({ variant, size, asChild, className, ...props })` (Radix `Slot` for `asChild`), `Badge`, `Input`, `Dialog`, `DialogTrigger`, `DialogContent` (`showCloseButton` default true), `DialogOverlay`, `DialogHeader`, `DialogFooter`, `DialogTitle`, `DialogDescription`, `DialogClose` on `@radix-ui/react-dialog`; same attrs/classes rule as Task 7 with `className`.

- [ ] **Step 1: Write the failing tests** (@testing-library/react, happy-dom): the same four cases as Task 7, with `className`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run tests and build (also type-check against `@types/react@18` and `@19`) → PASS.
- [ ] **Step 5: Commit** `feat(ui-react): button, badge, input and dialog on recipes`.

### Task 9: `aapm/ui-php` pilots

**Files:**

- Create: `packages/ui-php/composer.json` (`aapm/ui-php`, PSR-4 `Aapm\Ui\`), `packages/ui-php/src/Contract.php` (loads `contract.json`, copied from `@aapm/recipes` dist at build), `packages/ui-php/src/Attrs.php`, `packages/ui-php/src/Cells/{Button,Badge,Input,Dialog}Cell.php` (CodeIgniter 4 View Cells), `packages/ui-php/resources/views/components/{button,badge,input,dialog}.blade.php`, `packages/ui-php/resources/views/cells/*.php`, `packages/ui-php/package.json` (`build` = copy contract)
- Test: `packages/ui-php/tests/run.php` (plain PHP asserts, run by `pnpm --filter ui-php test` → `php tests/run.php`)

**Interfaces:**

- Consumes: `dist/contract.json` (Task 4).
- Produces: `Attrs::for(string $recipe, string $slot, array $props): string` → escaped HTML attributes (`data-slot`, `data-variant`, `data-size`, plus passthrough `class`, `id`, `aria-*`); unknown axis values pass through as given (Review Focus 1). Dialog markup is the Bootstrap `.modal` structure with the contract attributes, so `aapm-motion.js` animates it.

- [ ] **Step 1: Write the failing tests:** `Attrs::for('button','root',['variant'=>'outline','size'=>'sm'])` returns `data-slot="button" data-variant="outline" data-size="sm"`; defaults fill missing axes; values are HTML-escaped (`"><script>` stays text); the Button cell renders `<button type="button" data-slot="button" …>Simpan</button>`.
- [ ] **Step 2:** Run `php packages/ui-php/tests/run.php` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run → PASS; `composer validate` in `packages/ui-php` passes.
- [ ] **Step 5: Commit** `feat(ui-php): CodeIgniter 4 cells and Blade components for the pilots`.

### Task 10: `apps/parity` — web parity gate

**Files:**

- Create: `apps/parity/stories/{button,badge,input,dialog}.ts`, `apps/parity/pages/{vue,react,css,bootstrap}/index.html` + `entry.ts`, `apps/parity/scripts/render-php.ts`, `apps/parity/src/{collect,compare}.ts`, `apps/parity/tests/parity.spec.ts`, `apps/parity/playwright.config.ts`, `apps/parity/vite.config.ts`, `apps/parity/package.json`
- Test: `apps/parity/tests/parity.spec.ts`, `apps/parity/src/__tests__/compare.test.ts`

**Interfaces:**

- Consumes: `@aapm/ui-vue`, `@aapm/ui-react`, `@aapm/css`, `aapm/ui-php`.
- Produces:
  - stories as data: `interface Story { id: string, recipe: string, props: Record<string,string>, text?: string, states: Array<'default'|'hover'|'focus'|'open'|'closed'|'invalid'> }`; each page renders every story into `<section data-story="id">` (CSS page: contract markup; Bootstrap page: Bootstrap markup — `.btn btn-outline-secondary btn-sm`, `.badge`, `.form-control`, `.modal` — with `aapm-bootstrap.css` + `aapm-motion.js`; PHP page: output of the cells).
  - `collect(page, storyId): Promise<SlotSnapshot[]>` with `interface SlotSnapshot { slot: string, box: {w:number,h:number}, style: Record<string,string>, motion: { animationName, animationDuration, animationDelay, animationTimingFunction, transitionProperty, transitionDuration, transitionTimingFunction } }` (style keys: `padding*`, `margin*`, `gap`, `border*Width`, `border*Radius`, `color`, `backgroundColor`, `borderColor`, `boxShadow`, `fontFamily`, `fontSize`, `fontWeight`, `lineHeight`, `letterSpacing`, `opacity`).
  - `compare(ref: SlotSnapshot[], other: SlotSnapshot[]): Mismatch[]` — colours exact, lengths ±0.5 px, motion strings equal.

- [ ] **Step 1: Write the failing unit test** `compare.test.ts`: a 0.4 px width difference passes, 0.6 px fails; `rgb(49, 129, 57)` vs `rgb(49, 129, 58)` fails; `animationDuration '0.34s'` vs `'0.2s'` fails.
- [ ] **Step 2: Write the parity spec**: for each renderer ∈ {react, css, bootstrap, php}, story, viewport ∈ {375, 1280}, scheme ∈ {light via none, dark via `.dark`, `[data-theme='dark']`, `[data-bs-theme='dark']`} (Review Focus 3), and state (keyboard Tab for `focus` (Review Focus 5), click trigger for `open`, Escape for `closed`): `compare(vueSnapshot, otherSnapshot)` is empty and the `pixelmatch` diff of the story's screenshot is ≤ 0.1 % of its pixels. A second project runs with `reducedMotion: 'reduce'` and asserts the dialog reaches `data-state=closed` and is removed / hidden within 500 ms and `document.body` is not `inert` (Review Focus 4).
- [ ] **Step 3:** Run `pnpm --filter parity test:e2e` → FAIL (pages not built).
- [ ] **Step 4:** Implement the pages, PHP rendering (`php -r` including the cells, writing `pages/php/index.html`), collect and compare.
- [ ] **Step 5:** Run until PASS. A mismatch is fixed in the recipe, the compiler, the bridge or the renderer that differs from Vue — never by loosening the tolerance.
- [ ] **Step 6: Commit** `feat(parity): web parity gate for the pilots`.

### Task 11: `@aapm/ui-native` pilots and native parity

**Files:**

- Create: `packages/ui-native/src/{button,badge,input,dialog}.tsx`, `packages/ui-native/src/index.ts`, `packages/ui-native/package.json` (ships TS source for Metro), `apps/playground-native/` (Expo 57 app: `app/index.tsx` gallery, `app/parity.tsx`, Uniwind config from `uniwindTheme()`), `apps/parity/scripts/native-readout.ts`
- Test: `packages/ui-native/src/__tests__/pilots.test.tsx`, `apps/parity/tests/native.spec.ts`

**Interfaces:**

- Consumes: pilot recipes with `platform: 'native'`, `uniwindTheme()` (Task 2), `toReanimated()` (Task 5).
- Produces: `Button`, `Badge`, `Input`, `Dialog*` with the same props as Task 8 (`className` passed to Uniwind); dialog on `@rn-primitives/dialog`, entering/exiting from `toReanimated(MOTION.popIn/popOut)`; `app/parity.tsx` logs one line per story slot: `AAPM_PARITY {"story":…,"slot":…,"layout":{w,h},"style":StyleSheet.flatten(…)}`.

- [ ] **Step 1:** Locate the Android SDK (AVD `Medium_Phone_API_37.0` exists; set `ANDROID_HOME`, put `platform-tools` on PATH) and record the path in `apps/playground-native/README.md`. Probe whether Uniwind resolves `className` in a Vitest/Jest environment; if it does, `native.spec.ts` reads styles in Node, otherwise it reads the `AAPM_PARITY` lines with `adb logcat -d -s ReactNativeJS`.
- [ ] **Step 2: Write the failing tests:** `pilots.test.tsx` — `<Button variant="outline" size="sm">` passes `button.classes({variant:'outline',size:'sm'},'native').root` to the pressable; `native.spec.ts` — for every story slot, the native `layout` (dp = CSS px at density 1) and the shared style keys (`paddingTop/Right/Bottom/Left`, `borderRadius`, `borderWidth`, `backgroundColor`, `color`, `fontSize`, `fontWeight`, `lineHeight`, `letterSpacing`) equal the Vue web snapshot at 375 px within the Task 10 tolerances.
- [ ] **Step 3:** Run → FAIL.
- [ ] **Step 4:** Implement the components, the playground and the read-out.
- [ ] **Step 5:** Run until PASS; take one emulator screenshot per story and save to `apps/parity/review/native/*.png` for the release review.
- [ ] **Step 6: Commit** `feat(ui-native): pilots on Uniwind with native parity read-out`.

### Task 12: Docs and the verify gate

**Files:**

- Create: `packages/*/README.md`, `docs/contract.md` (the data-slot contract and how to add a component), `docs/adding-a-component.md`, `.github/workflows/verify.yml`
- Modify: root `README.md`

**Interfaces:**

- Produces: `pnpm verify` runs lint, unit tests, builds and the web parity gate; CI runs it on push (native parity stays a local/release step).

- [ ] **Step 1: Write the failing test** in `scripts/__tests__/workspace.test.ts`: every package has a `README.md` that names its install command and its peer dependencies.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Write the docs: per stack, the install and one usage snippet for each pilot (Vue, React, React Native, CodeIgniter 4 cell, Blade component, Bootstrap markup, plain HTML).
- [ ] **Step 4:** Run `pnpm verify` → PASS end to end.
- [ ] **Step 5: Commit** `docs: package docs, contract guide and the verify gate`.
