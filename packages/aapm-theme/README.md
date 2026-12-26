# @aapm/theme

The AAPM look for every stack in the AAPM ecosystem. It is **generated from the AAPM Vue template's own
tokens**, so a CodeIgniter Bootstrap page, a Next.js app, a React Native screen and the Vue app show the
same green, the same neutrals, the same focus ring and the same light/dark values.

Install a local tarball with `pnpm add /path/to/aapm-theme-<version>.tgz`. If the version is already published, install from npm with an account or CI credential that has read access to the private `@aapm` scope:

```sh
pnpm add @aapm/theme
```

## Quick start: web kit

Install the versioned file delivered with the kit, then choose **one** of these paths:

```sh
npm install ./aapm-theme-0.6.0.tgz
npm exec -- aapm-kit web ./public/aapm
```

Open `public/aapm/web/index.html` to browse, try, and download the HTML for 28 components. On a machine without Node.js, extract the Web Kit ZIP and open `web/index.html` directly. Copy `aapm-tokens.css`, `aapm-web.css`, and optionally `aapm-web.js` to any static assets folder. No access to a CDN, Vue, or Tailwind is needed. The optional script runs the application frame, number and date fields, document lines, messages, Tabs and Dialog; everything else is HTML and CSS.

Alternatively, use your bundler:

```js
import '@aapm/theme/tokens'
import '@aapm/theme/web'
// Optional behaviour (menu, fields, lines, messages, tabs, dialog); run after mounting if your app hydrates.
void import('@aapm/theme/web-init')
```

See [`examples/universal/`](examples/universal/README.md) for React, Svelte, Angular, and PHP. Use `@aapm/ui-vue` when you want the native Vue API. `aapm-kit` copies assets without patching your app or overwriting an existing directory.

## Build a whole screen without a framework

The web kit carries the same application shape as the Vue package, for Blade, CodeIgniter, Razor, plain PHP or any other server-rendered page.
Each part is one file in `dist/web/`:

- `app-frame.html`: nested menu that folds to icons with flyouts, sticky header, page body. Put `data-focus` on an Add or Edit page and the menu folds by itself; the reader's own choice stays in the `aapm_menu` cookie, so the server can print `data-collapsed` and nothing moves while the page loads.
- `list-card.html` and `stat.html`: one card per list, and figures that shrink with their box instead of being cut off.
- `form-layout.html`: four columns on a wide screen, two in a narrow card, one on a phone, in a page or a dialog alike.
- `number-field.html`: `data-aapm-number="currency"` shows `1.000.000,00` and posts `1000000`. Also `quantity`, `percent` and `integer`.
- `date-field.html`: `data-aapm-date` on a normal date input. Typed and shown day first, posted as `2026-12-23`.
- `line-items.html`: document lines that can be added and removed, each a stack of fields on a phone.
- `toast.html`: messages stacked at the bottom right, "Memuat data" always the lowest. From code: send `aapm-toast` or `aapm-wait` to `document`.

Fields and lines report through the `aapm-change` event (`event.detail.value` holds the plain value). Rows and fields added later start by themselves.
Without JavaScript the menu stays open, a number field takes a plain number and a date field is the browser's own.

## Ribbon, loader and MotionWords without Vue

The brand ribbon, the AAPM loader and the motion vocabulary of the template, for every web stack. Under `prefers-reduced-motion` and `<html data-aapm-animation="off">` the ribbon stands still and the words show their end state, at most with a short fade. Without WebGL the ribbon leaves the plain ground.

**A page the server renders** (Blade, CodeIgniter, Razor): load the files and write attributes. HTMX, Turbo and Livewire swaps are followed by themselves.

```html
<link rel="stylesheet" href="/aapm/aapm-tokens.css" />
<link rel="stylesheet" href="/aapm/aapm-words.css" />
<script src="/aapm/aapm-words.js" defer></script>

<div style="position: relative; isolation: isolate">
  <canvas data-aapm-ribbon data-tone="--chart-3" aria-hidden="true"></canvas>
  <button data-aapm-word="ripple">Simpan</button>
</div>
```

| Attribute                                    | What it does                                                                                                                                          |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `canvas[data-aapm-ribbon]`                   | The ribbon, behind the content of its parent. `data-tone`: a token name or CSS colour. `data-busy`: the page waits. `data-paused`: stands still       |
| `button[data-aapm-ribbon-pause]`             | Pauses the ribbon of the same parent. Write it with `hidden`; it shows only while something can move. A `<path>` inside morphs between pause and play |
| `data-aapm-word="ripple"`                    | A wave from the touch point                                                                                                                           |
| `magnetic`, `tilt`, `spotlight`, `dock`      | Follow a mouse; nothing on touch                                                                                                                      |
| `reveal-lines`, `reveal-words`               | A title rises once when it is first seen (loads anime.js). For plain text                                                                             |
| `scroll-progress`, `parallax`, `auto-hide`   | A reading bar, layers with `data-depth`, a header that steps aside                                                                                    |
| `morph-button` with `[data-state-for]` parts | Shows its `busy` part while its form is sent and ignores a second press                                                                               |
| `live-list`                                  | Children that are added, removed or reordered (by HTMX, Livewire, your script) fade and glide by themselves                                           |
| `flash`, `bump`                              | A row that came in changed is tinted for a moment (`data-tone`); a badge pops when its text changes                                                   |
| `hold`                                       | A button that acts only when held: sends `aapm-confirm`, then submits its form. `data-ms`                                                             |
| `reorder`                                    | Drag `[data-mw-handle]` or use Space and the arrows; sends `aapm-reorder` with `detail.from` and `detail.to`                                          |
| `drop-zone` on `.mw-drop`                    | Dropped files go into the `<input type="file">` inside, as if chosen; sends `aapm-files`                                                              |
| `countdown` with `data-seconds`              | Seconds into `[data-mw-seconds]`, a `[data-mw-ring]` stroke empties; sends `aapm-done`                                                                |
| `timed` on `.mw-timed`                       | Hides itself when its `.mw-timer` bar has run out (`aapm-timeout`); rests while hovered or focused                                                    |
| `route-progress` on `.mw-route`              | A thin line from the click or form that leaves for another page until that page is there                                                              |
| `scroll-spy`, `scroll-edges`, `raise-bar`    | A table of contents that follows the reader, faded edges on a box that scrolls, a bar that becomes a sheet                                            |
| `zoom`, `highlight`, `rotate-words`          | A picture that opens large (`data-zoom-src`), a marker behind a phrase, a slot that turns through `data-words="a\|b"`                                 |
| `pull-refresh`                               | Touch: pull the list down to reload the page, or cancel `aapm-refresh` and pass your promise to `detail.wait`                                         |

**The third set** is a file of its own, `aapm-words-more.js` (63 kB gzipped). The runtime fetches it from beside `aapm-words.js` the first time a page uses one of these attributes, and never otherwise:

| Attribute                                                                         | What it does                                                                                                                                                                    |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sort-rows`, `row-expand`, `col-resize` on a `<table>`                            | Rows glide to their sorted place (`th[data-mw-sort]`), a `tr[data-mw-detail]` unfolds, columns take the width they are given (`data-key` remembers it)                          |
| `tree`, `tab-bar`, `tab-overflow`, `hover-pill`                                   | A tree with the keyboard of a tree, a bar whose marker travels, tabs that move into a menu when they do not fit, a highlight that follows                                       |
| `details`, `sheet-stack`, `nudge`, `carousel`, `flip-card`, `fab-menu`            | The browser's own `<details>` unfolding, panels over panels, a `<dialog>` that wants an answer, slides, a card with a back, a button that opens its actions                     |
| `resize-panels`, `compare`, `lens`, `snap-corner`                                 | A divider (`data-min`, `data-max`, `data-key`), before and after, a magnifier, a button that lives in a corner                                                                  |
| `kanban`, `drag-select`, `wheel-picker`, `long-press`, `favorite`                 | Send `aapm-move`, `aapm-select`, `aapm-pick`, `aapm-long-press` and `aapm-favorite` with what happened in `detail`                                                              |
| `first-error` on a `<form>`                                                       | Messages beside the fields, a summary in `[data-mw-errors]`, and the first mistake in view and focused                                                                          |
| `rating`, `tag-input`, `char-limit`, `auto-grow`, `clearable`, `placeholder-type` | Fields: stars over radios, tags (`data-tags`, posted as `data-name`), a ring for `maxlength`, a textarea as tall as its text, a clear button, examples (`data-examples="a\|b"`) |
| `peek-password`, `conditional`, `check-mixed` with `data-for`                     | `data-for` is a selector for the other half: the password, the control that opens the fields, the boxes under the master                                                        |
| `scrub-number` on a `<label>`                                                     | Drag the label to change its number                                                                                                                                             |
| `back-to-top`, `large-title`, `jump-to`, `scroll-steps`, `legend-toggle`          | The way back up, a title that moves into its bar, links that land below a sticky bar, a picture per step, series that switch off                                                |
| `blur-in`, `shine-text`, `annotate`, `empty-state`, `live-time`, `recording`      | Once when seen: focus, a glint, a pen stroke (`data-kind="circle"`), a drawing. A `<time>` that stays true, the length of a recording                                           |

The words that need more than an element (`dragBetween` with your own data, `autosave`, `unsavedBar`, `wizard`, `donut`, `gauge`, `heatmap`, `setLevel`…) are functions: `const { gauge } = await AapmWords.loadMoreWords()`, or `import { gauge } from '@aapm/theme/words'`.

Several words go together, separated by a space. A form that leaves for another page sets the ribbon behind it to busy, for at most 20 seconds. If your own script sends the form (`fetch`, `hx-post`, `wire:submit`), set `data-busy` on the canvas and call `AapmWords.setActionState(button, 'busy')`, then take both back with the answer. `const stop = AapmWords.startAapmWords()` returns the running cleanup; `data-manual` on the script tag leaves the start to you.

**Livewire** rewrites the page after every answer, as the server last knew it. Put `wire:ignore` around what lives in the browser: the ribbon with its pause button, and every amount. An amount shows `1.000.000,00`, and `wire:model` would send exactly that, so take the plain figure from `aapm-change`. A date works with `wire:model` as it is. Tried with Livewire 4 on Laravel 13:

```blade
<div wire:ignore>
  <input class="aapm-web-input" value="{{ $amount }}" data-aapm-number="currency" x-on:aapm-change="$wire.amount = $event.detail.value" />
</div>
<input class="aapm-web-input" type="date" wire:model="date" value="{{ $date }}" data-aapm-date />

<form x-data x-on:submit.prevent="
  AapmWords.setActionState($refs.save, 'busy')
  $wire.save().finally(() => AapmWords.setActionState($refs.save, 'idle'))
">
```

To change an ignored amount from the server, set the input's `value` to the plain figure and send it a `change` event.

Safari stops all movement once a page starts to leave. The button still shows its `busy` part there, but the ribbon and the loader stand still until the next page comes.

**React, Svelte, Angular or any bundler**: call the words. Each returns its own cleanup, and importing is safe on a server.

```js
import { mountRibbon, ripple } from '@aapm/theme/words'
import '@aapm/theme/words.css' // already inside /theme, /bootstrap, /tailwind and /motion

useEffect(() => ripple(button.current), [])
useEffect(() => mountRibbon(canvas.current, { tone: '--chart-3' }).stop, [])
```

The rest of the vocabulary (`morphPath`, `morphText`, `flip`, `growFrom`, `shareElement`, `revealFrom`, `flyTo`, `delta`, `swipeRow`, `streamText`, `celebrate`, `flowLines`…) is in the types. Words that only need a class (`mw-typing`, `mw-scan`, `mw-strength`, `mw-steps`, `mw-spark`, `mw-highlight`) are in `words.css`. A word that has something to tell the page sends an event that bubbles; where a plain page has an obvious next step (send the form, reload, hide the toast) the word takes it unless you cancel the event. `aapm-words.js` is about 24 kB gzipped, `aapm-words-more.js` 63 kB more on pages that use it; with a bundler you only ship the words you import. anime.js is a file of its own (31 kB) that `revealText`, `scramble`, `drawLines` and `travel` fetch on first use: a chunk in a bundler, and beside a classic script `aapm-words-anime.js`, found from the script's own URL. Copy all three files. Opened from disk (`file://`) a browser refuses these files, and the page stays as it is.

**The loader**: `<span class="aapm-web-ring" role="img" aria-label="Memuat data"></span>` from `aapm-web.css`; inside an `aapm-web-button` it becomes the small mark in the colour of the label. With Bootstrap, `.spinner-border` draws it.

**A sign-in page**: [`examples/universal/sign-in.html`](examples/universal/sign-in.html), one card over the ribbon with the AAPM lockup, a busy state and a dark theme.

## Pick your stack

| Stack                                                                                 | Use                                            | Section                                                                                                                     |
| ------------------------------------------------------------------------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Vue 3 + Tailwind 4 (this template, ERP V2 Laravel + Vue)                              | the template itself, or `@aapm/theme/tailwind` | [Tailwind 4](#tailwind-css-4-vite-nextjs-laravel-sveltekit-astro)                                                           |
| CodeIgniter 4 / Laravel Blade / plain HTML with **Bootstrap 5.3** (aapm_prod, Dashly) | `aapm-bootstrap.css`                           | [Bootstrap](#bootstrap-53-codeigniter-laravel-blade-plain-html)                                                             |
| Bootstrap or Dashly **compiled from Sass**                                            | `_aapm.scss` + `aapm-bootstrap.css`            | [Bootstrap Sass](#bootstrap-from-sass-dashly-custom-bootstrap-builds)                                                       |
| React / Next.js 15–16 + Tailwind 4 (farm.aapm.co.id web, aapm-operations)             | `@aapm/theme/tailwind`                         | [Next.js](#nextjs-app-router)                                                                                               |
| React 18 + **Tailwind 3**, Laravel Mix + Tailwind 3 (academy, getpress)               | `tailwind-preset.cjs` + `aapm-theme.css`       | [Tailwind 3](#tailwind-css-3)                                                                                               |
| Svelte / SvelteKit, Astro, vanilla Vite                                               | `@aapm/theme/tailwind` or `aapm-theme.css`     | [Tailwind 4](#tailwind-css-4-vite-nextjs-laravel-sveltekit-astro) / [Plain CSS](#plain-css-capacitor-webviews-static-pages) |
| React Native / Expo (farm mobile)                                                     | `@aapm/theme/react-native`                     | [React Native](#react-native--expo)                                                                                         |
| Jetpack Compose, SwiftUI, Flutter, WPF                                                | `aapm-kit native <platform> <folder>`          | [Native apps](#native-apps-compose-swiftui-flutter-wpf)                                                                     |
| Capacitor / WebView, static pages, email-free HTML                                    | `aapm-theme.css`                               | [Plain CSS](#plain-css-capacitor-webviews-static-pages)                                                                     |
| Charts in any JS library (ECharts, Chart.js, Unovis)                                  | `@aapm/theme/js`                               | [JS tokens](#js--ts-tokens-charts-node-scripts)                                                                             |
| Design tools with DTCG 2025.10 support                                                | `@aapm/theme/design-tokens`                    | [Design tools](#design-tools)                                                                                               |
| Any web server's error pages                                                          | `status-pages/*.html`                          | [Status pages](#status-pages)                                                                                               |

## Files

| File                                      | Contains                                                                                                                                                                             |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `dist/aapm-tokens.css`                    | CSS custom properties only (`--primary`, `--muted-foreground`, `--success`, `--chart-1`, tones, egg types `--egg-tl-0xx`…), light + dark                                             |
| `dist/aapm-web.css`                       | Opt-in, reset-free `aapm-web-*` component styles. Load after `aapm-tokens.css`.                                                                                                      |
| `dist/aapm-web.js`                        | Optional behaviour: application frame, number and date fields, document lines, messages, Tabs and Dialog; `@aapm/theme/web-init` or a script tag.                                    |
| `dist/aapm-words.js` · `.mjs` · `.css`    | Brand ribbon and MotionWords [without Vue](#ribbon-loader-and-motionwords-without-vue); `aapm-words-more.*` (third set) and `aapm-words-anime.*` (anime.js) are fetched on first use |
| `dist/brand/`                             | The Cloud ERP lockup (light and dark) and the white AAPM mark for a sign-in page                                                                                                     |
| `dist/web/`                               | 28 copyable HTML fragments and their searchable offline catalog.                                                                                                                     |
| `dist/aapm-layout.css`                    | the layout layer only: overflow guards, `aapm-` primitives, z-index layers (needs the tokens)                                                                                        |
| `dist/aapm-theme.css`                     | tokens + base (body font and colours, focus ring, `.aapm-chip`, reduced motion) + layout                                                                                             |
| `dist/aapm-bootstrap.css`                 | theme + Bootstrap 5.3 adapter. Load **after** `bootstrap.min.css`                                                                                                                    |
| `dist/aapm-recipes.css`                   | ERP recipes: bumper, solid KPI, egg identity and heat tables, sticky tables, corner wait, tabs, active nav. Also inside `aapm-theme.css` and `aapm-bootstrap.css`                    |
| `dist/_aapm.scss`                         | Sass variables for Bootstrap source builds, plus `$aapm-light`, `$aapm-dark`, `$aapm-palette` maps                                                                                   |
| `dist/aapm-tailwind.css`                  | theme + the Tailwind 4 theme (`bg-primary`, `text-muted-foreground`, `rounded-card`, `shadow-card`, `eyebrow`…)                                                                      |
| `dist/tailwind-preset.cjs`                | Tailwind 3 preset with the **same class names** as the Tailwind 4 theme                                                                                                              |
| `dist/aapm-tokens.mjs` · `.cjs` · `.d.ts` | resolved values (`#rrggbb`, px, ms, bezier points) for JS, TypeScript and React Native                                                                                               |
| `dist/aapm-tokens.json`                   | resolved values in the legacy `$type` / `$value` token format                                                                                                                        |
| `dist/aapm-native-tokens.json`            | Resolved light/dark values for non-web UIs, independent of language and framework.                                                                                                   |
| `dist/native/<platform>/`                 | Source files for React Native, Jetpack Compose, SwiftUI, Flutter and WPF: tokens, springs, loader, motion and a guide                                                                |
| `dist/aapm-design-tokens.json`            | Structured DTCG 2025.10 tokens, including alpha colors, dimensions, durations and layered shadow.                                                                                    |
| `dist/status-pages/*.html`                | the AAPM status pages (egg numerals): 400 to 504, `maintenance.html`, `offline.html`                                                                                                 |

**Dark mode** follows any of `class="dark"` (Vue app, next-themes `attribute="class"`, Tailwind),
`data-theme="dark"` (next-themes default, DaisyUI) or `data-bs-theme="dark"` (Bootstrap) on `<html>`.

## Rules for everyone working on an AAPM screen

`AGENTS.md` (next to this file) is the shared rulebook: where values come from, metric and egg-type identity colours, the
recipes, wait states (corner wait for every navigation, splash only for a page still building its UI, region overlay for a region) and the
layout guards. `skills/aapm-theme/SKILL.md` is the same as a checklist skill: copy that folder into a consumer repo's
`.agents/skills/` or `.claude/skills/` so coding agents load it.

## Bootstrap 5.3 (CodeIgniter, Laravel Blade, plain HTML)

```html
<html lang="id" data-bs-theme="light">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css" />
  <link rel="stylesheet" href="/assets/aapm/aapm-bootstrap.css" />
</html>
```

CodeIgniter 4: copy `dist/aapm-bootstrap.css` to `public/assets/aapm/` and link it with
`<?= base_url('assets/aapm/aapm-bootstrap.css') ?>` in the layout view, after Bootstrap and after the
admin theme's own CSS (Dashly) so AAPM wins where both set a colour.

In a Bootstrap project with a module bundler, load the CSS and start the optional motion bridge from the package exports.

```js
import 'bootstrap/dist/css/bootstrap.min.css'

import '@aapm/theme/bootstrap'
import * as bootstrap from 'bootstrap'

import { startAapmMotion } from '@aapm/theme/motion-js'

window.bootstrap = bootstrap
startAapmMotion({ bootstrap: true })
```

Use `data-bs-theme="light"` or `data-bs-theme="dark"` on `<html>`. Providing `window.bootstrap` lets the bridge resolve Bootstrap instances when closing an animated dropdown or modal.

The build writes the file's selectors in the form Chrome can index: a list such as
`:is([data-slot='card'], .card)` becomes `:is([data-slot='card']), :is(.card)`, with the same matches and the same
specificity (`scripts/bucket-selectors.mjs`). Chrome then tries each rule only on elements that carry its class,
attribute or tag, which keeps style recalculation cheap on large pages. Copy the file as it is; do not hand-edit it.

No Sass build is needed: Bootstrap 5.3 reads its colours as CSS variables, and the adapter points them at
AAPM tokens. The `--bs-*-rgb` triplets (used by `.text-secondary`, `.bg-primary`, `.text-bg-*`, `.link-*`)
are computed from the same tokens at build time. Covered: buttons (all status variants and outlines),
forms (input group, check, switch, range, validation), cards, dropdowns, modals, offcanvas, toasts,
popovers, tooltips, navbar, nav pills/tabs/underline, breadcrumbs, pagination, list groups, accordions,
progress, tables, alerts and badges.

What the adapter adds beyond colour:

- Focus is drawn at full strength (3 px `--ring`, WCAG 1.4.11) on every control, including the ones
  Bootstrap compiles with a 25% blue shadow (nav links, page links, accordion, close button).
- Text in brand green uses the deep green (`--aapm-primary-ink`), because `#318139` as text on the
  off-white canvas is 4.49:1. Fills keep the Brand Core green. A build-time guard fails `pnpm theme:build`
  if any filled-button or outline pair drops below 4.5:1 in either mode.
- Long names, IDs and URLs wrap inside labels, nav, breadcrumbs, pagination, list groups, accordions,
  badges and buttons instead of scrolling the page sideways; `.row > *` gets `min-width: 0`.
- A focused `.visually-hidden-focusable` skip link sits above sticky headers.

For status chips use `<span class="aapm-chip" data-tone="green"><span class="aapm-chip__dot"></span>Aktif</span>`
(tones: neutral, green, lime, teal, blue, violet, pink, red, orange, amber).

## Bootstrap from Sass (Dashly, custom Bootstrap builds)

```scss
@import '@aapm/theme/scss'; // or a relative path to dist/_aapm.scss
@import 'bootstrap/scss/bootstrap'; // or the admin theme's entry
```

Then load `aapm-bootstrap.css` after the compiled CSS: it carries the runtime light/dark tokens and the
components Bootstrap compiles from fixed values. Your own Sass can read every AAPM colour per scheme:
`map-get($aapm-dark, 'muted-foreground')`. See `examples/bootstrap-sass/main.scss`.

## Tailwind CSS 4 (Vite, Next.js, Laravel, SvelteKit, Astro)

```css
/* src/main.css (Next.js: app/globals.css) */
@import 'tailwindcss';
@import '@aapm/theme/tailwind'; /* or a relative path to dist/aapm-tailwind.css */
```

The theme is imported into Tailwind's `base` layer, so every utility still overrides it. Class names
match the Vue template, so markup moves between projects unchanged.

### React with Vite

Use the Tailwind Vite plugin and import the CSS entry above from the React application's entry module. Set the `dark` class on `document.documentElement` for dark mode. Standard React markup can use utilities such as `bg-primary`, `rounded-control`, and `rounded-card`. For a value used in a chart or inline style, import `aapmTheme` from `@aapm/theme/js` and use the same color scheme as the document.

## Next.js (App Router)

`app/globals.css` as above, with `postcss.config.mjs` = `{ plugins: { '@tailwindcss/postcss': {} } }`.
In `app/layout.tsx` import the fonts (`@fontsource-variable/inter`, `@fontsource-variable/outfit`) and
wrap the app in `next-themes` with `attribute="class"`. See `examples/nextjs/app/`.

## Tailwind CSS 3

```js
// tailwind.config.js
module.exports = {
  presets: [require('@aapm/theme/tailwind-preset')],
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx,vue,php,blade.php}'],
}
```

```css
/* the AAPM variables first, then Tailwind */
@import '@aapm/theme/theme';
@tailwind base;
@tailwind components;
@tailwind utilities;
```

The preset reads the CSS variables, so light/dark and opacity modifiers (`bg-primary/10`) both work. It
has the same colour names as the Tailwind 4 theme (checked by the tests). Needs Tailwind 3.4.1 or later
(the `dark` variant uses `darkMode: ['variant', …]`). See `examples/tailwind3/`.

## Native apps (Compose, SwiftUI, Flutter, WPF)

The same theme and the same movement where there is no HTML. The numbers are generated from the sources the web uses (`src/assets/tokens`, `src/motion-words/motion.json` and `kit.json`, the icon outlines, the spring solver), each in the units and the language of the platform. Around them is a small hand-written kit of ordinary source files that belongs in your app:

```sh
npm exec -- aapm-kit native compose ./app/src/main/kotlin/id/co/aapm/theme
```

`compose`, `flutter`, `react-native`, `swiftui` or `wpf`; the folder must be new. Each has a `README.md` with the code to paste.

|                         | React Native                          | Jetpack Compose                                      | SwiftUI                                                   | Flutter                                   | WPF                              |
| ----------------------- | ------------------------------------- | ---------------------------------------------------- | --------------------------------------------------------- | ----------------------------------------- | -------------------------------- |
| Colours, type, radius   | yes                                   | yes, with Material 3                                 | yes                                                       | yes, with Material 3                      | yes, as a `ResourceDictionary`   |
| Springs                 | physical                              | physical                                             | physical                                                  | physical                                  | the solved curve as an easing    |
| Loader (orbit and pure) | yes                                   | yes                                                  | yes                                                       | yes                                       | yes                              |
| Press, entrance, shake  | yes                                   | yes                                                  | yes                                                       | yes                                       | yes                              |
| Morph                   | yes                                   | yes                                                  | yes                                                       | yes                                       | yes                              |
| Rolling number          | yes                                   | yes                                                  | SwiftUI's own, on our spring                              | yes                                       | yes                              |
| Bottom sheet            | follows the finger                    | follows the finger                                   | follows the finger                                        | follows the finger                        | opens on the spring, no drag     |
| Ribbon                  | still picture                         | the web's shader (Android 13+), without fibres (10+) | the web's shader in Metal                                 | moves, without the fine fibres            | still, worked out once in code   |
| Reduced motion          | followed live                         | followed live                                        | followed live                                             | live on Android, at build on iOS          | read when a movement starts      |
| Checked by              | run in Expo on an Android 15 emulator | compiled, run on an Android 15 emulator              | compiled for macOS and iOS, tested on an iPhone simulator | run on an Android 15 emulator, not on iOS | compiled and drawn on Windows 11 |

What stays on the web: the other MotionWords, the ERP patterns, tables and forms. Use the platform's own controls with these colours.

## React Native / Expo

`@aapm/theme/react-native` is the kit of the table above; its [guide](dist/native/react-native/README.md) lists what it needs. For the values alone, without Reanimated, CSS variables do not exist in React Native, so use the resolved ones:

```ts
import { useColorScheme } from 'react-native'

import { aapm } from '@aapm/theme/js'

const colors = aapm.colors[useColorScheme() === 'dark' ? 'dark' : 'light']
// colors.primary, colors.primaryForeground, aapm.radius.control (px), aapm.tones.light.green.bg
// Reanimated: Easing.bezier(...aapm.motion.easing.out), duration aapm.motion.duration.base
```

Colours are `#rrggbb`, or `#rrggbbaa` where the token is translucent; React Native reads both. See
`examples/react-native/aapm-theme.ts`. farm.aapm.co.id keeps its own `@aapm/design-tokens`; this module
is for apps that should look like the AAPM template.

## Plain CSS (Capacitor, WebViews, static pages)

Use only the token and web component sheets if you need to preserve the host application's styles:

```js
import '@aapm/theme/tokens'
import '@aapm/theme/web'
```

Without a bundler, copy `dist/aapm-tokens.css` and `dist/aapm-web.css` to your assets and link them in that order. Add `dist/aapm-web.js` with `<script defer>` only if you use one of the interactive parts (application frame, number and date fields, document lines, messages, Tabs and Dialog). For all 28 components, open the offline catalog at `dist/web/index.html`. The `web` stylesheet does not reset the document or require a framework. Business rules (e.g. submitting a form) belong to the host.

Use `@aapm/theme/web-recipes` for the catalog metadata and `@aapm/theme/web-examples/<id>.html` for individual files. Apply `.dark` or `data-theme="dark"` to `<html>`. If you need the larger theme bundle with fonts, global defaults, and layout utilities instead, use:

```html
<link rel="stylesheet" href="aapm-theme.css" />
<div class="aapm-grid-wrap">
  <ul class="aapm-grid aapm-grid--fit">
    <li class="aapm-card">
      <p class="aapm-eyebrow">Produksi telur</p>
      <p class="aapm-metric">6.793 kg</p>
      <div class="aapm-card__footer"><button class="aapm-focus">Detail</button></div>
    </li>
  </ul>
</div>
```

Layout primitives (all prefixed `aapm-` so they never collide with a framework's own `.card` or `.btn`):
`aapm-container`, `aapm-stack`, `aapm-cluster`, `aapm-split`, `aapm-grid` (+ `--fit`, `--balanced`),
`aapm-card` (+ `__title`, `__body`, `__footer`), `aapm-metric`, `aapm-eyebrow`, `aapm-empty`,
`aapm-table-wrap`, `aapm-num`, `aapm-truncate`, `aapm-clamp-2`, `aapm-break`, `aapm-visually-hidden`.
Z-index layers `--aapm-z-raised` … `--aapm-z-toast` interlock with Bootstrap's own scale.

## JS / TS tokens (charts, Node scripts)

```js
import { aapm, aapmTheme } from '@aapm/theme/js'

const series = ['chart1', 'chart2', 'chart3', 'chart4', 'chart5'].map(k => aapmTheme('light')[k])
```

## Design tools

Use `@aapm/theme/design-tokens` (`dist/aapm-design-tokens.json`) for tooling that supports the [DTCG Format Module 2025.10](https://www.designtokens.org/tr/2025.10/format/). In Style Dictionary, select `usesDtcg: true`. The original `@aapm/theme/json` entry still returns the legacy shape with hex colors and CSS strings.

Run `npm exec -- aapm-kit tokens ./design/aapm` to vendor the files without a browser dependency. `@aapm/theme/native-tokens` is data, not widgets: use its `colors.light` / `colors.dark`, `radius`, `spacingUnit`, `fontFamily`, and `motion` to configure native controls. Colors are sRGB `#RRGGBB` and `#RRGGBBAA` (alpha last). This package does not include a Figma component library or native controls for iOS, Android, or Flutter.

## Fonts

The tokens name **Inter** (UI) and **Outfit** (display headings) and fall back to the system font.
Load them yourself: `@fontsource-variable/inter` and `@fontsource-variable/outfit` in a JS project,
Google Fonts on a server-rendered page, `expo-font` in React Native.

## Status pages

Copy `dist/status-pages/` to the web root (e.g. `public/errors/`) and point the server at them:

```apache
ErrorDocument 404 /errors/404.html
ErrorDocument 503 /errors/maintenance.html
```

Inside the Vue template the same design runs as a component (`src/components/aapm/status-page`,
shared with ERP V2) on `/errors/<code>`, `/errors/maintenance` and any unknown route.

## Updating

The package is built, not edited. Change tokens in the template (`src/assets/tokens/*.css`, or
`pnpm tokens:sync` for the brand masters) or the adapter sources in `packages/aapm-theme/src/`, then run
`pnpm theme:build`. `pnpm theme:check` and `src/design-system/__tests__/aapm-theme.test.ts` fail when
`dist/` is out of date; the tests also check the Bootstrap triplets, the Sass and JS values against the
token hex values, the Tailwind 3 preset against the Tailwind 4 names, and tone contrast.

Examples (open through the template dev server, e.g. `/packages/aapm-theme/examples/bootstrap.html`):
`bootstrap.html`, `vite-tailwind/` (`pnpm exec vite build --config packages/aapm-theme/examples/vite-tailwind/vite.config.mjs`),
`tailwind3/`, `nextjs/`, `react-native/`, `bootstrap-sass/`.
