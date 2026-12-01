import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Hardening guard for the navigation shell (B2a). Every shell surface takes its type, radius,
 * stacking, motion and focus from the tokens and interaction utilities in src/assets/index.css, so
 * one control looks and moves the same on every screen. These checks keep it that way: a
 * hand-written value fails here instead of drifting in one screen at a time.
 */
const ROOT = process.cwd()
const SHELL = join(ROOT, 'src/components/aapm/shell')
const INDEX_CSS = readFileSync(join(ROOT, 'src/assets/index.css'), 'utf8')
const SOURCES = readdirSync(SHELL)
  .filter(f => f.endsWith('.vue'))
  .map(name => ({ name, src: readFileSync(join(SHELL, name), 'utf8') }))

/** Pattern → why it is banned. Each rule names the token or utility to use instead. */
const RULES: [RegExp, string][] = [
  [/transition-all\b/, 'transition-all animates everything (use aapm-motion)'],
  [/ease-in-out|\bease-in\b|\bease-out\b|\blinear\b/, 'default easing (use ease-aapm or ease-emphasis)'],
  [/#[0-9a-f]{6}\b|#(?=[0-9a-f]*[a-f])[0-9a-f]{3}\b/i, 'literal hex colour (use a token)'],
  [/(?<![-\w])z-(?:\[|\d+\b)/, 'magic z-index (use a layer token, z-(--z-*))'],
  [/\btext-\[[0-9.]+(?:px|rem)\]/, 'arbitrary font size (use text-micro or text-page)'],
  [/\brounded-(?:[trblse]{1,2}-)?\[/, 'arbitrary radius (use a radius token)'],
  [/\bduration-\d+/, 'literal duration (use duration-(--motion-*))'],
  [/\bshadow-(?:md|lg|xl|2xl)\b/, 'harsh shadow (use shadow-(--shadow-pop) or shadow-(--shadow-card))'],
  [/\bfocus-visible:ring-\[/, 'hand-written focus ring (use aapm-focus)'],
  [/\bfocus-visible:outline-none\b/, 'hand-written focus reset (use aapm-focus)'],
  [/\bactive:scale-/, 'hand-written press (use aapm-press)'],
  [/\btransition-(?:colors|transform|opacity|\[)/, 'hand-written transition (use aapm-motion)'],
  [/\btracking-\[/, 'arbitrary tracking (use tracking-display or eyebrow)'],
]

describe('shell hardening', () => {
  it('index.css defines every shell token and interaction utility', () => {
    const tokens = [
      '--text-micro',
      '--text-page-lg',
      '--radius-island',
      '--radius-island-core',
      '--radius-island-item',
      '--radius-surface-core',
      '--motion-micro',
      '--motion-state',
      '--motion-island',
      '--z-chrome',
      '--z-sidebar',
      '--z-skip',
      '--shell-clearance',
      '--shell-island-inset',
      '--shell-island-hide',
      '--shell-sheet-inset',
    ]
    for (const token of tokens)
      expect(INDEX_CSS, token).toContain(`${token}:`)
    for (const util of ['aapm-focus', 'aapm-press', 'aapm-motion'])
      expect(INDEX_CSS, util).toContain(`@utility ${util}`)
  })

  for (const { name, src } of SOURCES) {
    it(`${name} takes its values from tokens`, () => {
      for (const [pattern, why] of RULES)
        expect(src.match(pattern)?.[0] ?? null, `${name}: ${why}`).toBeNull()
    })

    it(`${name} declares a data-slot on its root`, () => {
      expect(src, name).toMatch(/data-slot="[a-z-]+"/)
    })
  }

  it('backdrop blur only sits on sticky or fixed chrome', () => {
    for (const { name, src } of SOURCES.filter(s => s.src.includes('backdrop-blur')))
      expect(/sticky|fixed/.test(src), name).toBe(true)
  })

  it('the one !important is the documented brand-bumper exception', () => {
    const hits = SOURCES.flatMap(({ name, src }) => (src.includes('!important') ? [name] : []))
    expect(hits).toEqual(['AuthShell.vue'])
    expect(SOURCES.find(s => s.name === 'AuthShell.vue')!.src).toContain('#176')
  })
})
