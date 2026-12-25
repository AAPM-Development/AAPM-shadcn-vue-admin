import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { contrast, parseColor, parseLength, toHex } from '../../../scripts/theme-values.mjs'

/**
 * @aapm/theme (packages/aapm-theme): the AAPM tokens for every stack other than this Vue app
 * (plain CSS, Bootstrap 5.3 CSS and Sass, Tailwind 4 and 3, JS / React Native, design tools). The package is
 * generated from this app's own token files, so these checks keep it from drifting.
 */
const ROOT = process.cwd()
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')
const PKG = 'packages/aapm-theme'
const DIST = `${PKG}/dist`
const require = createRequire(import.meta.url)

function hexToken(name: string): string {
  const all = ['brand.generated.css', 'primitives.css', 'semantic.css'].map(f => read(`src/assets/tokens/${f}`)).join('\n')
  const value = new RegExp(String.raw`${name}:\s*([^;]+);`).exec(all)?.[1].trim() ?? ''
  const ref = /^var\((--[\w-]+)\)$/.exec(value)?.[1]
  return ref ? hexToken(ref) : value.toLowerCase()
}

function rgb(hex: string) {
  const n = Number.parseInt(hex.replace('#', ''), 16)
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`
}

function triplet(css: string, block: RegExp, name: string) {
  const body = block.exec(css)?.[1] ?? ''
  return new RegExp(String.raw`${name}:\s*([\d, ]+);`).exec(body)?.[1].trim()
}

interface Tokens {
  colors: Record<'light' | 'dark', Record<string, string>>
  tones: Record<'light' | 'dark', Record<string, { bg: string, fg: string, border: string, dot: string }>>
  palette: Record<string, string>
  radius: Record<string, number>
  z: Record<string, number>
  motion: { duration: Record<string, number>, easing: Record<string, number[]> }
}

/** These run the whole theme build in a child process: 5 s is not enough on a busy machine. */
const BUILD_MS = 60_000

describe('@aapm/theme package', () => {
  it('dist is built from the current app tokens (pnpm theme:build)', () => {
    expect(() => execFileSync('node', ['scripts/build-theme.mjs', '--check'], { cwd: ROOT, stdio: 'pipe' })).not.toThrow()
  }, BUILD_MS)

  it('generates font licenses as text so Git checkout line endings do not cause drift', () => {
    const result = execFileSync(process.execPath, ['--input-type=module', '-e', `
      import { buildTheme } from './scripts/build-theme.mjs'
      const { files } = await buildTheme()
      const licenses = Object.entries(files).filter(([name]) => name.startsWith('fonts/') && name.endsWith('-LICENSE.txt'))
      const binaries = Object.entries(files).filter(([name]) => name.endsWith('.woff2'))
      console.log(JSON.stringify({
        licenses: Object.fromEntries(licenses.map(([name, body]) => [name, typeof body === 'string' && !body.includes(String.fromCharCode(13))])),
        binariesIntact: binaries.length > 0 && binaries.every(([, body]) => Buffer.isBuffer(body)),
      }))
    `], { cwd: ROOT, encoding: 'utf8' })
    expect(JSON.parse(result)).toEqual({
      licenses: {
        'fonts/inter-LICENSE.txt': true,
        'fonts/outfit-LICENSE.txt': true,
      },
      binariesIntact: true,
    })
  }, BUILD_MS)

  it('dark tokens answer the app class, next-themes / DaisyUI data-theme and Bootstrap data-bs-theme', () => {
    const tokens = read(`${DIST}/aapm-tokens.css`)
    expect(tokens.match(/\.dark,\n\[data-theme='dark'\],\n\[data-bs-theme='dark'\] \{/g)?.length).toBeGreaterThanOrEqual(2)
  })

  it('every entry in package.json exports exists', () => {
    type Export = string | { [condition: string]: Export }
    const files = (target: Export): string[] => typeof target === 'string' ? [target] : Object.values(target).flatMap(files)
    const pkg = JSON.parse(read(`${PKG}/package.json`)) as { exports: Record<string, Export> }
    const targets = Object.entries(pkg.exports)
      .filter(([key]) => !key.includes('*'))
      .flatMap(([, target]) => files(target))
    for (const target of targets)
      expect(existsSync(join(ROOT, PKG, target)), target).toBe(true)
  })

  it('the theme carries the layout layer (overflow guards, card grid, z layers)', () => {
    const theme = read(`${DIST}/aapm-theme.css`)
    for (const rule of ['.aapm-grid {', '.aapm-card__footer {', 'margin-top: auto', '.aapm-table-wrap {', '--aapm-z-modal: 1055', 'overflow-wrap: anywhere'])
      expect(theme).toContain(rule)
    expect(theme).not.toMatch(/(?:html|body)\s*\{[^}]*overflow-x:\s*hidden/)
  })

  it('the static status pages ship with the app and with the package', () => {
    const pages = readdirSync(join(ROOT, 'public/errors')).filter(f => f.endsWith('.html'))
    expect(pages).toEqual(expect.arrayContaining(['404.html', '500.html', '503.html', 'maintenance.html', 'offline.html']))
    for (const p of pages)
      expect(existsSync(join(ROOT, DIST, 'status-pages', p)), p).toBe(true)
  })

  it('all standalone error pages use the offline ERP card, control sizes and local typefaces', () => {
    const pages = readdirSync(join(ROOT, 'public/errors')).filter(f => f.endsWith('.html'))
    const styles = new Set<string>()
    for (const p of pages) {
      const html = read(`public/errors/${p}`)
      const css = (html.match(/<style>([\s\S]*?)<\/style>/)?.[1] ?? '').replace(/:\s+/g, ':').replace(/'/g, '"')
      styles.add(css)
      expect(/fonts\.(?:googleapis|gstatic)|requestAnimationFrame|<canvas/.test(html), p).toBe(false)
      expect(css.includes('font-family:"Inter Variable"') && css.includes('font-family:"Outfit Variable"'), p).toBe(true)
      expect(css.includes('border-radius:var(--radius-control)') && css.includes('border-radius:var(--radius-card)'), p).toBe(true)
      expect(css.includes('var(--text-page)') && css.includes('var(--font-display)'), p).toBe(true)
      expect(html.match(/<h1\b/g)?.length, p).toBe(1)
      expect(html.includes('class="btn btn-primary"'), p).toBe(true)
      for (const match of css.matchAll(/url\("([^"?]+\.woff2)"\)/g)) {
        expect(existsSync(join(ROOT, 'public/errors', match[1]!)), p).toBe(true)
        expect(existsSync(join(ROOT, DIST, 'status-pages', match[1]!)), p).toBe(true)
      }
    }
    expect(styles.size).toBe(1)
  })

  it('the status pages stay verbatim copies (a formatter once rewrote public/errors on commit)', () => {
    const pages = readdirSync(join(ROOT, 'public/errors')).filter(f => f.endsWith('.html'))
    for (const p of pages) {
      const app = read(`public/errors/${p}`).replace(/\r\n/g, '\n')
      const pkg = read(`${DIST}/status-pages/${p}`).replace(/\r\n/g, '\n')
      expect(app === pkg, p).toBe(true)
    }
    const eslintConfig = read('eslint.config.mjs')
    expect(eslintConfig).toContain('\'public/errors/**\'')
  })
})

describe('@aapm/theme value resolver', () => {
  it('converts oklch to the sRGB hex the browser renders', () => {
    expect(toHex(parseColor('oklch(0.145 0 0)')!)).toBe('#0a0a0a')
    expect(toHex(parseColor('oklch(0.985 0 0)')!)).toBe('#fafafa')
    expect(toHex(parseColor('oklch(0.577 0.245 27.325)')!)).toBe('#e7000b')
  })

  it('keeps transparency from color-mix with transparent and oklch alpha', () => {
    expect(toHex(parseColor('oklch(1 0 0 / 10%)')!)).toBe('#ffffff1a')
    expect(toHex(parseColor('color-mix(in oklab, #3bc07a 16%, transparent)')!)).toBe('#3bc07a29')
  })

  it('evaluates calc() lengths to px', () => {
    expect(parseLength('calc(0.5rem - 2px)')).toBe(6)
    expect(parseLength('calc(0.5rem + 4px)')).toBe(12)
  })
})

describe('@aapm/theme Tailwind', () => {
  it('the Tailwind 4 adapter carries the app\'s theme names and stays in the base layer', () => {
    const tw = read(`${DIST}/aapm-tailwind.css`)
    for (const name of ['--color-primary: var(--primary)', '--color-muted-foreground', '--radius-card', '--shadow-card', '--font-display', '--text-micro', '@utility eyebrow'])
      expect(tw).toContain(name)
    expect(tw).toContain(`@import './aapm-core.css' layer(base);`)
    expect(tw).toContain(`@import './aapm-components.css' layer(components);`)
    expect(tw).toContain(`@import './aapm-motion.css';`)
  })

  it('the Tailwind 3 preset offers every Tailwind 4 colour name', () => {
    const preset = require(join(ROOT, DIST, 'tailwind-preset.cjs')) as { theme: { extend: { colors: Record<string, string> } }, darkMode: unknown }
    const tw4 = [...read(`${DIST}/aapm-tailwind.css`).matchAll(/^\s*--color-([\w-]+):/gm)].map(m => m[1])
    expect(Object.keys(preset.theme.extend.colors).sort()).toEqual([...new Set(tw4)].sort())
    expect(preset.theme.extend.colors.primary).toBe('color-mix(in oklab, var(--primary) calc(<alpha-value> * 100%), transparent)')
    expect(JSON.stringify(preset.darkMode)).toContain('[data-bs-theme=\\"dark\\"]')
  })

  it('uses concrete brand radii for Tailwind 3 and 4 without CSS variable cycles', () => {
    const tokens = read(`${DIST}/aapm-tokens.css`)
    const tw4 = read(`${DIST}/aapm-tailwind.css`)
    const preset = require(join(ROOT, DIST, 'tailwind-preset.cjs')) as { theme: { extend: { borderRadius: Record<string, string> } } }
    for (const [name, value] of [
      ['control', 'calc(var(--radius) - 2px)'],
      ['panel', 'var(--radius)'],
      ['card', 'calc(var(--radius) + 4px)'],
      ['shell', 'calc(var(--radius) + 8px)'],
    ] as const) {
      const reference = `var(--aapm-radius-${name})`
      expect(tokens).toContain(`--aapm-radius-${name}: ${value};`)
      expect(tokens).toContain(`--radius-${name}: ${reference};`)
      expect(tw4).toContain(`--radius-${name}: ${reference};`)
      expect(preset.theme.extend.borderRadius[name]).toBe(reference)
    }
  })
})

describe('@aapm/theme JS, JSON and Sass', () => {
  const esm = read(`${DIST}/aapm-tokens.mjs`)
  const cjs = require(join(ROOT, DIST, 'aapm-tokens.cjs')) as { aapm: Tokens, aapmTheme: (s?: 'light' | 'dark') => Record<string, string> }
  const t = cjs.aapm

  it('eSM and CJS carry the same values', () => {
    const body = /export const aapm = (\{[\s\S]*?\n\})\n/.exec(esm)?.[1] ?? ''
    expect(JSON.parse(body)).toEqual(t)
    expect(cjs.aapmTheme('dark')).toBe(t.colors.dark)
  })

  it('brand and status hex values are the token values', () => {
    expect(t.colors.light.primary).toBe(hexToken('--aapm-brand-core-green'))
    expect(t.colors.dark.primary).toBe(hexToken('--aapm-green-550'))
    expect(t.colors.light.success).toBe(hexToken('--success'))
    expect(t.colors.dark.success).toBe(hexToken('--aapm-status-success-dark'))
    expect(t.palette.coreOrange).toBe(hexToken('--aapm-brand-core-orange'))
  })

  it('radius, motion and z layers are numbers React Native can use', () => {
    expect(t.radius).toEqual({ base: 8, control: 6, panel: 8, card: 12, shell: 16 })
    expect(t.motion.duration.base).toBe(220)
    expect(t.motion.easing.out).toEqual([0.22, 1, 0.36, 1])
    expect(t.z.modal).toBeGreaterThan(t.z.sticky)
  })

  it('every tone chip keeps text ≥ 4.5:1 on its wash in both schemes', () => {
    for (const scheme of ['light', 'dark'] as const) {
      for (const [hue, tone] of Object.entries(t.tones[scheme])) {
        const bg = parseColor(tone.bg)!
        // dark washes are translucent: measure on the dark card
        const surface = parseColor(t.colors[scheme].card)!
        const wash = bg.a < 1 ? { r: bg.r * bg.a + surface.r * (1 - bg.a), g: bg.g * bg.a + surface.g * (1 - bg.a), b: bg.b * bg.a + surface.b * (1 - bg.a), a: 1 } : bg
        expect(contrast(parseColor(tone.fg)!, wash), `${scheme} ${hue}`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it('the DTCG JSON mirrors the JS values', () => {
    const json = JSON.parse(read(`${DIST}/aapm-tokens.json`)) as { light: { color: Record<string, { $type: string, $value: string }> }, radius: Record<string, { $value: string }> }
    expect(json.light.color.primary).toEqual({ $type: 'color', $value: t.colors.light.primary })
    expect(json.radius.card.$value).toBe('12px')
  })

  it('the Sass variables match the CSS adapter', () => {
    const scss = read(`${DIST}/_aapm.scss`)
    expect(scss).toContain(`$primary: ${t.colors.light.primary} !default;`)
    expect(scss).toContain(`$danger: ${t.colors.light.danger} !default;`)
    expect(scss).toContain('$focus-ring-opacity: 1 !default;')
    expect(scss).toMatch(/\$aapm-dark: \(\n {2}'background': #0a0a0a,/)
  })
})

describe('@aapm/theme Bootstrap adapter', () => {
  const css = read(`${DIST}/aapm-bootstrap.css`)
  // the generated triplet blocks open with --bs-primary-rgb
  const light = /:root,\n\[data-bs-theme='light'\] \{\n( {2}--bs-primary-rgb[\s\S]*?)\n\}/
  const dark = /\[data-bs-theme='dark'\],\n\[data-theme='dark'\],\n\.dark \{\n( {2}--bs-primary-rgb[\s\S]*?)\n\}/
  const withName = (block: RegExp, name: string) => triplet(css, block, name)

  it.each([
    ['--bs-primary-rgb', '--aapm-brand-core-green'],
    ['--bs-success-rgb', '--success'],
    ['--bs-warning-rgb', '--warning'],
    ['--bs-danger-rgb', '--danger'],
    ['--bs-info-rgb', '--info'],
    ['--bs-link-color-rgb', '--aapm-brand-digital-deep-green'],
    ['--aapm-primary-ink-rgb', '--aapm-brand-digital-deep-green'],
  ])('light %s is the rgb of %s', (bs, token) => {
    expect(withName(light, bs)).toBe(rgb(hexToken(token)))
  })

  it.each([
    ['--bs-primary-rgb', '--aapm-green-550'],
    ['--bs-success-rgb', '--aapm-status-success-dark'],
    ['--bs-warning-rgb', '--aapm-status-warning-dark'],
    ['--bs-danger-rgb', '--aapm-status-danger-dark'],
    ['--bs-info-rgb', '--aapm-status-info-dark'],
    ['--bs-link-color-rgb', '--aapm-green-400'],
  ])('dark %s is the rgb of %s', (bs, token) => {
    expect(withName(dark, bs)).toBe(rgb(hexToken(token)))
  })

  it('gives text-secondary and body utilities the AAPM neutrals, not Bootstrap greys', () => {
    expect(withName(light, '--bs-secondary-rgb')).toBe('105, 105, 105')
    expect(withName(dark, '--bs-body-bg-rgb')).toBe('10, 10, 10')
  })

  it('draws Bootstrap focus at full strength instead of the 25% default', () => {
    expect(css).toMatch(/--bs-focus-ring-color: var\(--ring\)/)
    expect(css).toMatch(/\.form-control:focus,[\s\S]*?box-shadow: 0 0 0 3px var\(--ring\)/)
    expect(css).toMatch(/\.nav-link:focus-visible,[\s\S]*?box-shadow: 0 0 0 3px var\(--ring\)/)
  })

  it('recolours the components Bootstrap compiles with fixed hex values', () => {
    for (const rule of ['.btn-success,', '--bs-list-group-active-bg: var(--nav-active)', '--bs-accordion-btn-focus-box-shadow', '.form-range::-webkit-slider-thumb', '.text-bg-success'])
      expect(css).toContain(rule)
  })

  it('stops long content from widening Bootstrap rows and badges', () => {
    expect(css).toMatch(/\.row > \* \{\n {2}min-width: 0;/)
    expect(css).toMatch(/\.badge \{[\s\S]*?white-space: normal;/)
  })
})
