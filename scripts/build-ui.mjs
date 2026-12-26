/**
 * The visual and motion layer of @aapm/theme, compiled from the Vue template's own sources so other
 * stacks render the same thing, not an imitation of it:
 *
 *   aapm-motion.css      src/assets/index.css (base layer, global rules, @utility blocks as plain classes)
 *                        + motion.css, motion/*.css, scrollbar, chart theme, adaptive density
 *   aapm-components.css  every shadcn-vue component's classes (cva variants, cn() strings) compiled into
 *                        `[data-slot]` rules, plus their Bootstrap twins (bootstrap-slots.mjs)
 *   aapm-motion.js/.mjs  the app's motion modules + the Bootstrap bridge, bundled without Vue
 *   aapm-words.js/.mjs   the brand ribbon and MotionWords; aapm-words-more.* the third set and
 *                        aapm-words-anime.* anime.js, each loaded by the first word that needs it
 *   aapm-words.css       their styles alone (also inside aapm-motion.css), for pages that keep their own base styles
 *   aapm-web.js          the behaviour of the web kit; its fields run on the same src/lib code as the Vue fields
 *   fonts/*              the self-hosted Inter Variable and Outfit Variable files the app loads
 *
 * Called by scripts/build-theme.mjs; everything is generated, nothing is copied by hand.
 */
import { execFile } from 'node:child_process'
import { readdirSync, readFileSync, realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import process from 'node:process'

import { BOOTSTRAP_SLOTS, SLOT_EXTRAS } from '../packages/aapm-theme/src/bootstrap-slots.mjs'
import { extractSlots, extraSlot, slotRules } from './ui-slots.mjs'

const require = createRequire(import.meta.url)
/** @tailwindcss/node is the compiler @tailwindcss/vite uses (a dependency of it, not of the app). */
const TAILWIND = require.resolve('@tailwindcss/vite')
const tw = createRequire(TAILWIND)('@tailwindcss/node')

export const DARK_SELECTORS = ['.dark', `[data-theme='dark']`, `[data-bs-theme='dark']`]
const DARK_IS = `:is(${DARK_SELECTORS.join(', ')})`
const DARK_VARIANT = `@custom-variant dark (&:is(${DARK_SELECTORS.map(s => `${s} *`).join(', ')}));`

/** The app's own utilities, emitted as plain classes for stacks without Tailwind. */
const APP_UTILITIES = ['eyebrow', 'aapm-focus', 'aapm-press', 'aapm-motion', 'aapm-reveal', 'numeric', 'rise-stagger', 'shimmer', 'shimmer-once', 'shimmer-reverse', 'shimmer-none', 'animate-rise', 'animate-accordion-down', 'animate-accordion-up', 'sr-only']

/** Stylesheets main.ts loads after index.css, in its order (themes.css is the in-app accent picker). */
const PLAIN_SHEETS = ['motion.css', 'motion/index.css', 'scrollbar.css', 'chart-theme.css', 'adaptive-density.css']

/** Classes that mark an element for group- and peer- variants; they have no CSS of their own. */
const MARKER = /^(?:group|peer)(?:\/[\w-]+)?$/
/** Classes in components/ui that Tailwind has no CSS for, in the app either. Any other one missing stops the build. */
const NO_CSS = new Set(['scroll-fade-b', 'origin-top-center'])

function at(css, head) {
  const start = css.indexOf(head)
  if (start < 0)
    throw new Error(`no "${head}" in src/assets/index.css`)
  let depth = 0
  for (let i = start; i < css.length; i++) {
    if (css[i] === '{')
      depth++
    else if (css[i] === '}' && --depth === 0)
      return css.slice(start, i + 1)
  }
  throw new Error(`unterminated "${head}"`)
}

/** `.dark x` in a plain stylesheet also answers next-themes' and Bootstrap's dark attributes. */
export function widenDark(css) {
  return css.replace(/(^|[\s,(>+~])\.dark(?=[\s.:,[>+~)])/gm, `$1${DARK_IS}`)
}

/** Inlines `@import './x.css'` of the plain motion stylesheets. */
function inlineImports(rel, read) {
  const dir = dirname(rel)
  return read(rel).replace(/^@import '\.\/([^']+)';$/gm, (_, f) => inlineImports(join(dir, f).replace(/\\/g, '/'), read))
}

function replaceOnce(css, from, to) {
  if (!css.includes(from))
    throw new Error(`src/assets/index.css no longer contains ${JSON.stringify(from)}: update scripts/build-ui.mjs`)
  return css.replace(from, to)
}

// Streams, not readFileSync(0) and writeFileSync(1): on Linux those pipes do not block and a large sheet ends in EAGAIN.
const OPTIMIZE = `
  import { createRequire } from 'node:module'
  import { text } from 'node:stream/consumers'
  const { optimize } = createRequire(process.argv[1])('@tailwindcss/node')
  process.stdout.write(optimize(await text(process.stdin), { minify: false }).code)
`

function optimizeOnce(css) {
  return new Promise((resolve, reject) => {
    const child = execFile(process.execPath, ['--input-type=module', '-e', OPTIMIZE, TAILWIND], { encoding: 'utf8', maxBuffer: 1 << 26 }, (error, code) => error ? reject(error) : resolve(code))
    child.stdin.end(css)
  })
}

/**
 * Lightning CSS (1.30 to 1.33) loses a few rules of our component sheet in about 1 of 60 processes. The same input
 * gives the same answer for the life of a process, so asking again in this one proves nothing: take the answer that
 * three processes agree on.
 */
async function optimizeCss(css) {
  const votes = new Map()
  for (let round = 0; round < 4; round++) {
    for (const code of await Promise.all([1, 2, 3].map(() => optimizeOnce(css)))) {
      votes.set(code, (votes.get(code) ?? 0) + 1)
      if (votes.get(code) === 3)
        return code
    }
  }
  throw new Error('Lightning CSS gave a different stylesheet on every run. Run the build again.')
}

async function compileCss(entry, root, candidates = []) {
  const compiler = await tw.compile(entry, { base: root, onDependency: () => {} })
  return optimizeCss(compiler.build(candidates))
}

/* ---------- aapm-motion.css ---------- */

async function motionCss(root, read) {
  let entry = read('src/assets/index.css')
  entry = replaceOnce(entry, `@import 'tailwindcss';`, `@import 'tailwindcss/theme.css' layer(theme);`)
  entry = replaceOnce(entry, `@import 'tw-animate-css';`, '')
  entry = replaceOnce(entry, `@custom-variant dark (&:is(.dark *));`, DARK_VARIANT)
  entry = entry.replace(/^@import '\.\/tokens\/[^']+';$/gm, '') // tokens ship in aapm-tokens.css
  const compiled = await compileCss(`${entry}\n@tailwind utilities;\n`, join(root, 'src/assets'), APP_UTILITIES)
  const plain = PLAIN_SHEETS.map(f => `/* ── src/assets/${f} ── */\n${widenDark(inlineImports(`src/assets/${f}`, read))}`).join('\n')
  return `/* ── src/assets/index.css (compiled) ── */\n${compiled}\n${plain}`
}

/** The styles of the ribbon, the words and the loader, without the app's base layer. */
function wordsCss(read) {
  const sets = [...read('src/assets/motion/index.css').matchAll(/^@import '\.\/(words\/[^']+)';$/gm)].map(m => m[1])
  return ['words.css', 'wait.css', ...sets].map(f => widenDark(read(`src/assets/motion/${f}`))).join('\n')
}

/* ---------- aapm-components.css ---------- */

const BS = new Map(BOOTSTRAP_SLOTS.map(s => [s.slot, s]))

/** The selector list of one compiled rule: the data-slot form and its Bootstrap twin. */
function withBootstrap(name, rule) {
  const bs = BS.get(name)
  if (!bs)
    return rule.selector
  const extra = rule.axis ? bs.axes?.[rule.axis]?.find(([v]) => v === rule.value)?.[1] : rule.axis === undefined ? bs.match : undefined
  return extra ? `${rule.selector}, ${extra}` : rule.selector
}

/** Tailwind preflight for the elements a component styles (the app gets it from preflight.css). */
const RESET = `box-sizing: border-box; margin: 0; padding: 0; border: 0 solid; border-color: var(--border); outline-color: color-mix(in oklab, var(--ring) 50%, transparent);`
const CONTROL_RESET = `font: inherit; font-feature-settings: inherit; font-variation-settings: inherit; letter-spacing: inherit; color: inherit; border-radius: 0; background-color: transparent; opacity: 1;`
const CONTROLS = new Set(['button', 'input', 'textarea', 'native-select', 'select-trigger', 'checkbox', 'switch', 'radio-group-item', 'tabs-trigger', 'accordion-trigger', 'dialog-close', 'sheet-close'])

async function componentsCss(root, read) {
  const uiDir = join(root, 'src/components/ui')
  const { slots, tables } = extractSlots(uiDir)
  for (const extra of SLOT_EXTRAS)
    slots.set(extra.slot, extraSlot(uiDir, extra))

  const index = read('src/assets/index.css')
  const themes = [at(index, '@theme inline {'), at(index, '@theme static {')].join('\n')
  const prelude = `@import 'tailwindcss/theme.css' layer(theme);\n@import 'tw-animate-css';\n${DARK_VARIANT}\n${themes}\n`

  // Drop the classes known to have no CSS and say so. Any other one is a typo: stop rather than ship a hole.
  const ds = await tw.__unstable__loadDesignSystem(prelude, { base: root })
  const dropped = new Map()
  const valid = (name, classes) => {
    const list = classes.split(/\s+/).filter(Boolean).filter(c => !MARKER.test(c))
    const css = ds.candidatesToCss(list)
    const bad = list.filter((_, i) => css[i] === null)
    const lost = bad.filter(c => !NO_CSS.has(c))
    if (lost.length)
      throw new Error(`Tailwind has no CSS for "${lost.join(' ')}" in ${name}. A typo?`)
    const ok = list.filter(c => !bad.includes(c))
    if (bad.length)
      dropped.set(name, [...(dropped.get(name) ?? []), ...bad])
    return ok.join(' ')
  }

  const out = [`[data-slot] { ${RESET} }`]
  for (const name of [...slots.keys()].sort()) {
    const rules = slotRules(name, slots.get(name), tables)
    if (!rules.length)
      continue
    const bs = BS.get(name)
    const base = bs && bs.reset !== false ? `[data-slot='${name}'], ${bs.match}` : null
    if (base)
      out.push(`${base} { ${RESET}${CONTROLS.has(name) ? ` ${CONTROL_RESET}` : ''} }`)
    else if (CONTROLS.has(name))
      out.push(`[data-slot='${name}'] { ${CONTROL_RESET} }`)
    for (const rule of rules) {
      const classes = valid(name, rule.classes)
      if (classes)
        out.push(`${withBootstrap(name, rule)} { @apply ${classes}; }`)
    }
  }
  const css = await compileCss(`${prelude}\n${out.join('\n')}\n`, root)
  return { css, slots: slots.size, dropped }
}

/* ---------- aapm-motion.js / .mjs, aapm-words.js / .mjs, aapm-web.js ---------- */

async function bundleRuntime(root, banner) {
  const { build } = await import('vite')
  // motion-v re-exports framer-motion/dom; resolve that from motion-v's own folder (where pnpm links it)
  const motionV = realpathSync(join(root, 'node_modules/motion-v'))
  const framerDom = createRequire(join(motionV, 'package.json')).resolve('framer-motion/dom').replace(/dom\.js$/, 'dom.mjs').replace(/[\\/]cjs[\\/]/, '/es/')
  const common = {
    configFile: false,
    logLevel: 'silent',
    root,
    resolve: {
      alias: [
        { find: /^@\//, replacement: `${join(root, 'src').replace(/\\/g, '/')}/` },
        { find: /^motion-v$/, replacement: framerDom.replace(/\\/g, '/') },
      ],
    },
    define: { 'process.env.NODE_ENV': '"production"' },
  }
  const one = async (entry, format, fileName, what, { name = 'AapmMotion', external, ...output } = {}) => {
    const res = await build({
      ...common,
      build: {
        write: false,
        minify: true,
        target: 'es2022',
        lib: { entry: join(root, entry), formats: [format], name, fileName: () => fileName },
        rollupOptions: { external, output: { banner: banner(what), ...output } },
      },
    })
    const outputs = (Array.isArray(res) ? res : [res]).flatMap(r => r.output)
    return outputs.find(o => o.type === 'chunk').code.replace(/^(\/\/ )(?!node_modules\/).+?\/node_modules\//gm, '$1node_modules/')
  }
  const runtime = 'packages/aapm-theme/src/runtime'
  const motion = 'motion runtime (the Vue template\'s motion modules + Bootstrap bridge)'
  const words = 'the brand ribbon and MotionWords'
  // `import()` in a classic script resolves against the script's own URL, so both builds fetch the file beside them.
  const lazy = (type) => {
    const file = id => /[\\/]anime-kit$/.test(id) ? `./aapm-words-anime.${type}` : /[\\/]words-more$/.test(id) ? `./aapm-words-more.${type}` : id
    return { name: 'AapmWords', external: [/[\\/]anime-kit$/, /[\\/]words-more$/], paths: file }
  }
  const more = await one(`${runtime}/words-more.ts`, 'es', 'aapm-words-more.mjs', 'MotionWords, the third set', { minify: true })
  const anime = await one('src/components/aapm/motion/words/anime-kit.ts', 'es', 'aapm-words-anime.mjs', 'anime.js 5 (MIT, Julian Garnier), loaded by the words that need it', { minify: true })
  return {
    'aapm-motion.js': await one(`${runtime}/auto.ts`, 'iife', 'aapm-motion.js', motion),
    'aapm-motion.mjs': await one(`${runtime}/index.ts`, 'es', 'aapm-motion.mjs', motion),
    'aapm-words.js': await one(`${runtime}/words-auto.ts`, 'iife', 'aapm-words.js', words, lazy('js')),
    'aapm-words.mjs': await one(`${runtime}/words.ts`, 'es', 'aapm-words.mjs', words, lazy('mjs')),
    // The same module under two names: bundlers need .mjs in a CommonJS package, and nginx and others do not send .mjs as a script.
    'aapm-words-more.mjs': more,
    'aapm-words-more.js': more,
    'aapm-words-anime.mjs': anime,
    'aapm-words-anime.js': anime,
    'aapm-words-anime-LICENSE.txt': readFileSync(join(root, 'node_modules/animejs/LICENSE.md'), 'utf8').replaceAll('\r\n', '\n'),
    'aapm-web.js': await one(`${runtime}/web-app.ts`, 'iife', 'aapm-web.js', 'optional behaviour of the web components: menu, number and date fields, document lines, messages, tabs, dialog'),
  }
}

/* ---------- fonts ---------- */

/** The @font-face rules main.ts loads (fontsource index.css), pointed at dist/fonts, plus their files. */
function fonts(root) {
  const faces = []
  const files = {}
  for (const pkg of ['@fontsource-variable/inter', '@fontsource-variable/outfit']) {
    const dir = dirname(require.resolve(`${pkg}/package.json`))
    const css = readFileSync(join(dir, 'index.css'), 'utf8').replace(/\r\n/g, '\n')
    faces.push(css.replace(/url\(\.\/files\/([^)]+)\)/g, (_, f) => {
      files[`fonts/${f}`] = readFileSync(join(dir, 'files', f))
      return `url(./fonts/${f})`
    }))
    const license = readdirSync(dir).find(f => /^licen[cs]e/i.test(f))
    if (license)
      files[`fonts/${pkg.split('/')[1]}-LICENSE.txt`] = readFileSync(join(dir, license), 'utf8').replaceAll(String.fromCharCode(13, 10), '\n')
  }
  void root
  return { css: faces.join('\n'), files }
}

export async function buildUi({ root, read, banner }) {
  const [motion, components] = await Promise.all([motionCss(root, read), componentsCss(root, read)])
  const runtime = await bundleRuntime(root, banner)
  return { motion, words: wordsCss(read), components, runtime, fonts: fonts(root) }
}

/**
 * For aapm-bootstrap.css: every `[data-slot='x']` in the motion layer also matches its Bootstrap twin,
 * so presses, focus rings and transitions apply before the runtime has tagged the page.
 */
export function bootstrapSelectors(css) {
  return css.replace(/\[data-slot=(["'])([\w-]+)\1\]/g, (m, _q, slot) => {
    const bs = BS.get(slot)
    return bs ? `:is(${m}, ${bs.match})` : m
  })
}
