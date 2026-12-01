// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'

import horizontalWhite from '../../../../../public/brand/aapm-cloud-erp-horizontal-white.svg?raw'
import stackedWhite from '../../../../../public/brand/aapm-cloud-erp-stacked-white.svg?raw'
import { buildLockupMarkup } from '../brand-markup'

const parse = (markup: string) => new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement

describe.each([
  ['erp', horizontalWhite],
  ['erp-stacked', stackedWhite],
] as const)('live lockup markup (%s)', (variant, master) => {
  const svg = parse(buildLockupMarkup(master, variant, 'p1'))

  it('tags the emblem, its two fills, the main letters and the subline', () => {
    expect(svg.querySelectorAll('[data-logo-part="icon"]')).toHaveLength(1)
    expect(svg.querySelectorAll('[data-logo-part="main"]')).toHaveLength(1)
    expect(svg.querySelectorAll('[data-logo-part="sub"]')).toHaveLength(1)
    expect(svg.querySelector('[data-logo-fill="body"]')).not.toBeNull()
    expect(svg.querySelector('[data-logo-fill="head"]')).not.toBeNull()
    expect(svg.querySelectorAll('[data-logo-fill]')).toHaveLength(2)
    expect(svg.querySelectorAll('[data-logo-part="sub"] > *').length).toBeGreaterThan(0)
  })

  it('indexes each main letter in its own group for the stagger', () => {
    const letters = [...svg.querySelectorAll('[data-logo-letter]')]
    expect(letters.length).toBeGreaterThan(0)
    expect(letters.map(l => l.getAttribute('style'))).toEqual(letters.map((_, i) => `--letter:${i}`))
  })

  it('draws the emblem without outlines or clipping: the artwork stays the master', () => {
    expect(svg.querySelectorAll('[data-logo-part="icon"] [stroke]')).toHaveLength(0)
    expect(svg.querySelectorAll('[data-logo-sweep]')).toHaveLength(0)
  })

  it('renders at rest: no inline transform or opacity before the intro runs', () => {
    const moved = [...svg.querySelectorAll('[style]')].filter(el => /transform|opacity/.test(el.getAttribute('style') ?? ''))
    expect(moved).toHaveLength(0)
  })

  it('keeps ids and classes unique per instance', () => {
    const other = parse(buildLockupMarkup(master, variant, 'p2'))
    expect(svg.getAttribute('id')).not.toBe(other.getAttribute('id'))
    expect(svg.querySelector('style')!.textContent).not.toMatch(/\.cls-\d/)
  })
})
