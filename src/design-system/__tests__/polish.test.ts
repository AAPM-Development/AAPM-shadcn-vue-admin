import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createPinia, setActivePinia } from 'pinia'
import { describe, expect, it } from 'vitest'

import { DEFAULT_THEME, THEMES } from '@/constants/themes'
import { useThemeStore } from '@/stores/theme'

/**
 * Polish guard for the AAPM theme and UI. Each check pins one fix from the polish pass, so a
 * regression fails here instead of drifting back in one screen at a time: a preset that changes
 * nothing, a radius the theme declares but the store overrides, shadcn defaults that ignore the AAPM
 * curves and elevation, a focus ring at half strength, a focus removed without a replacement, a div
 * that acts as a button, full-height screens that ignore mobile browser chrome, logos without a
 * reserved size, and copy or demo data that does not belong in the product.
 */
const ROOT = process.cwd()
function read(rel: string) {
  return readFileSync(join(ROOT, rel), 'utf8')
}

function vueFiles(dir: string) {
  return readdirSync(join(ROOT, 'src', dir), { recursive: true })
    .map(f => String(f).replace(/\\/g, '/'))
    .filter(f => f.endsWith('.vue') && !f.includes('__tests__'))
    .map(f => `${dir}/${f}`)
}

function sourceFiles(dir: string) {
  return readdirSync(join(ROOT, 'src', dir), { recursive: true })
    .map(f => String(f).replace(/\\/g, '/'))
    .filter(f => /\.(?:vue|ts)$/.test(f) && !f.includes('__tests__'))
    .map(f => `${dir}/${f}`)
}

/** Lines of visible code (comments skipped) that match, as `path:line`. */
function scanLines(dirs: string[], test: (line: string) => boolean) {
  const hits: string[] = []
  for (const dir of dirs) {
    for (const f of sourceFiles(dir)) {
      read(`src/${f}`).split(/\r?\n/).forEach((line, i) => {
        if (!/^\s*(?:\/\/|\*|\/\*|<!--)/.test(line) && test(line))
          hits.push(`${f}:${i + 1}`)
      })
    }
  }
  return hits.filter(h => !h.startsWith('components/ui/') && !h.includes('polish.test'))
}

describe('theme', () => {
  it('every preset except the default has its own CSS block', () => {
    const themes = read('src/assets/themes.css')
    const silent = THEMES.filter(t => t !== DEFAULT_THEME && !themes.includes(`.theme-${t}`))
    expect(silent, 'presets that change nothing when selected').toEqual([])
  })

  it('presets leave the radius to the store', () => {
    expect(read('src/assets/themes.css')).not.toMatch(/--radius\s*:/)
  })

  it('the CSS radius default is the store default, so first paint matches the app', () => {
    setActivePinia(createPinia())
    const declared = /--radius:\s*([\d.]+)rem/.exec(read('src/assets/tokens/semantic.css'))?.[1]
    expect(Number(declared)).toBe(useThemeStore().radius)
  })

  it('shadcn defaults inherit the AAPM easing instead of Tailwind ease-in-out', () => {
    const css = read('src/assets/index.css')
    expect(css).toMatch(/--ease-in-out:\s*var\(--aapm-ease-out\)/)
    expect(css).toMatch(/--default-transition-timing-function:\s*var\(--aapm-ease-out\)/)
  })

  it('shadcn menus and dialogs use the AAPM popover elevation, not Tailwind shadows', () => {
    const css = read('src/assets/index.css')
    expect(css).toMatch(/--shadow-md:\s*var\(--popover-shadow\)/)
    expect(css).toMatch(/--shadow-lg:\s*var\(--popover-shadow\)/)
  })

  it('the focus ring is drawn at full strength (WCAG 1.4.11: 3:1 against the canvas)', () => {
    const focus = /@utility aapm-focus \{[\s\S]*?\n\}/.exec(read('src/assets/index.css'))?.[0] ?? ''
    expect(focus).toContain('ring-ring')
    expect(focus).not.toMatch(/ring-ring\/\d+/)
  })
})

describe('ui polish', () => {
  it('aapm components draw focus with aapm-focus, not hand-written focus rings', () => {
    const offenders = vueFiles('components/aapm').filter(f => /focus-visible:(?:ring|outline)/.test(read(`src/${f}`)))
    expect(offenders).toEqual([])
  })

  it('a removed outline always comes with a visible replacement (or is a programmatic focus target)', () => {
    const offenders = vueFiles('components/aapm').filter((f) => {
      const src = read(`src/${f}`)
      // a control inside an InputGroup: the group around it draws the ring
      return /\boutline-none\b/.test(src) && !/\baapm-focus\b|focus-visible:|data-slot="input-group-control"/.test(src) && !/tabindex="-1"/.test(src)
    })
    expect(offenders).toEqual([])
  })

  it('no page sizes a region with 100vh or 100vw; it uses dvh and full width', () => {
    const offenders = vueFiles('pages').filter(f => /\bh-screen\b|\bw-screen\b/.test(read(`src/${f}`)))
    expect(offenders).toEqual([])
  })

  it('the command search trigger is a button, not a click handler on a div', () => {
    expect(read('src/components/command-menu-panel/index.vue')).not.toMatch(/<div[^>]*@click/)
  })

  it('brand logos reserve their intrinsic size before they load', () => {
    const tags = read('src/pages/brand/components/brand-board.vue').match(/<img[\s\S]*?>/g) ?? []
    expect(tags.length).toBeGreaterThan(0)
    for (const tag of tags) {
      expect(tag, tag).toMatch(/\swidth="\d+"/)
      expect(tag, tag).toMatch(/\sheight="\d+"/)
    }
  })

  it('aapm components use the micro type token, not an arbitrary 11px', () => {
    const offenders = vueFiles('components/aapm').filter(f => /text-\[11px\]/.test(read(`src/${f}`)))
    expect(offenders).toEqual([])
  })
})

describe('copy and privacy', () => {
  it('visible copy uses no em dash or en dash', () => {
    expect(scanLines(['components', 'pages', 'stores', 'layouts'], line => /[—–]/.test(line))).toEqual([])
  })

  it('demo data carries no personal names or document numbers', () => {
    const names = /Rahmat Hidayat|Yulia Fitri|Doni Pratama|Andi Saputra|Rina Sari|Hendra Wijaya|Benjamin Canac/
    const docs = /\b(?:GRN|SO|PI|PO|JS|RT|MIX|JG|KL)-\d{4}-\d{2,6}\b/
    expect(scanLines(['components', 'pages', 'stores', 'composables', 'lib'], line => names.test(line) || docs.test(line))).toEqual([])
  })

  it('product UI has no emoji (the copyright sign is not an emoji)', () => {
    expect(scanLines(['components', 'pages'], line => /\p{Extended_Pictographic}/u.test(line.replace(/[©®]/g, '')))).toEqual([])
  })

  it('no template-author profile, stock avatar or fabricated review ships in the product', () => {
    const banned = /whbbit1999|bitmc\.bsky|space\.bilibili|avatar\.vercel\.sh|github\.com\/(?:benjamincanac|romhml|noook)|I love it/i
    expect(scanLines(['components', 'pages', 'layouts'], line => banned.test(line))).toEqual([])
  })

  it('the marketing logo wall shows the Vue mark, not the Vitess icon', () => {
    expect(read('src/components/marketing/logos.vue')).not.toContain('simple-icons:vitess')
  })

  it('auth, error and shell chrome carry no hardcoded English; copy goes through i18n', () => {
    const files = [
      'src/pages/auth/sign-up.vue',
      'src/pages/auth/forgot-password.vue',
      'src/pages/auth/otp.vue',
      'src/components/custom-error.vue',
      'src/pages/[...path].vue',
      'src/components/command-menu-panel/index.vue',
      'src/components/command-menu-panel/command-change-theme.vue',
      'src/components/toggle-theme.vue',
    ]
    const english = /\b(?:Sign Up|Sign In|Create Account|Forgot Password|Two-Factor|Verify|Go Back|Back to Home|Page Not Found|Type a command|No menu found|Toggle theme|Light|Dark|System)\b/
    const offenders = files.filter(f => english.test(read(f)))
    expect(offenders).toEqual([])
  })

  it('the app shell names the menu toggle in the app language, on every screen size', () => {
    const frame = read('src/components/aapm/kit/AppFrame.vue')
    expect(frame).toContain(`const toggleLabel = 'Buka atau tutup menu'`)
    expect(frame.match(/:aria-label="toggleLabel"/g)).toHaveLength(2)
  })

  it('shadcn focus rings are drawn at full strength by the documented override', () => {
    const css = read('src/assets/index.css')
    expect(css).toMatch(/\[data-slot\]:focus-visible:not\(\[aria-invalid='true'\]\) \{\s*--tw-ring-color: var\(--ring\);/)
  })
})
