import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { staggerDelay } from '../play'
import { flatten, morph, parsePath, resample } from '../shape'
import { springAt, springDuration, springLinear, SPRINGS } from '../spring'

const CIRCLE = 'M12 2a10 10 0 1 1 0 20a10 10 0 1 1 0-20Z'
const SQUARE = 'M2 2H22V22H2Z'
const CHECK = 'M5 13l4 4L19 7'
const CROSS = 'M6 6L18 18M18 6L6 18'

function bounds(d: string) {
  const points = flatten(d).flatMap(s => s.points)
  const xs = points.map(p => p.x)
  const ys = points.map(p => p.y)
  return { w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }
}

describe('springs', () => {
  it.each(Object.entries(SPRINGS))('%s starts at 0, ends at 1 and is at rest when its duration is over', (_, s) => {
    const end = springDuration(s) / 1000
    expect(springAt(s, 0)).toBeCloseTo(0, 6)
    for (let t = end; t < end * 1.5; t += end / 40)
      expect(Math.abs(springAt(s, t) - 1)).toBeLessThan(0.005)
  })

  it('follows the equation of motion (checked against a numeric integration)', () => {
    for (const s of [...Object.values(SPRINGS), { stiffness: 100, damping: 20, mass: 1 }, { stiffness: 100, damping: 40, mass: 1 }]) {
      for (const v0 of [0, 6]) {
        let x = 0
        let v = v0
        const h = 1e-5
        for (let i = 0; i < 25000; i++) {
          v += ((-s.stiffness * (x - 1) - s.damping * v) / s.mass) * h
          x += v * h
        }
        expect(springAt(s, 0.25, v0)).toBeCloseTo(x, 2)
      }
    }
  })

  it('are the same in the CSS tokens', () => {
    const css = readFileSync('src/assets/tokens/primitives.css', 'utf8').replace(/\s+/g, ' ')
    for (const [name, s] of Object.entries(SPRINGS)) {
      const token = css.match(new RegExp(`--mw-${name}: linear\\(\\s*(.*?)\\s*\\);`))?.[1]
      expect(`linear(${token})`, name).toBe(springLinear(s))
      expect(css, name).toContain(`--mw-${name}-time: ${springDuration(s)}ms;`)
    }
  })

  it('stays inside the UI budget and only `pop` visibly overshoots', () => {
    for (const [name, s] of Object.entries(SPRINGS)) {
      const peak = Math.max(...Array.from({ length: 200 }, (_, i) => springAt(s, i / 200)))
      expect(springDuration(s), name).toBeLessThan(650)
      expect(peak, name).toBeLessThan(name === 'pop' ? 1.25 : 1.03)
    }
  })

  it('writes a linear() that stays within half a percent of the curve', () => {
    for (const s of Object.values(SPRINGS)) {
      const stops = springLinear(s).slice(7, -1).split(', ').map(p => p.split(' '))
      const points = stops.map(([y, x], i) => [x ? Number.parseFloat(x) / 100 : i ? 1 : 0, Number(y)] as const)
      const total = springDuration(s) / 1000
      for (let i = 1; i < 100; i++) {
        const x = i / 100
        const k = points.findIndex(p => p[0] >= x)
        const [x0, y0] = points[k - 1]!
        const [x1, y1] = points[k]!
        expect(Math.abs(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0) - springAt(s, x * total))).toBeLessThan(0.006)
      }
      expect(points.length).toBeLessThan(40)
    }
  })
})

describe('stagger', () => {
  it('steps 40ms and never starts the last item later than 240ms', () => {
    expect([0, 1, 2].map(i => staggerDelay(i, 3))).toEqual([0, 40, 80])
    expect(staggerDelay(49, 50)).toBeCloseTo(240)
    expect(staggerDelay(0, 1)).toBe(0)
  })
})

describe('path parsing', () => {
  it('reads implicit lines, packed numbers and packed arc flags', () => {
    expect(parsePath('M0 0 10 0 10 10')).toEqual([['M', 0, 0], ['L', 10, 0], ['L', 10, 10]])
    expect(parsePath('m.5.5-1-1')).toEqual([['m', 0.5, 0.5], ['l', -1, -1]])
    expect(parsePath('M0 0a5 5 0 0110 0')).toEqual([['M', 0, 0], ['a', 5, 5, 0, 0, 1, 10, 0]])
  })

  it('measures arcs, curves and closed outlines', () => {
    expect(bounds(CIRCLE).w).toBeCloseTo(20, 1)
    expect(bounds(CIRCLE).h).toBeCloseTo(20, 1)
    const [square] = flatten(SQUARE)
    expect(square!.closed).toBe(true)
    expect(square!.points.at(-1)).toEqual({ x: 2, y: 2 })
    expect(flatten(CROSS)).toHaveLength(2)
  })

  it('resamples at equal distances', () => {
    const points = resample(flatten(SQUARE)[0]!.points, 40, true)
    const steps = points.map((p, i) => Math.hypot(p.x - points[(i + 1) % 40]!.x, p.y - points[(i + 1) % 40]!.y))
    expect(Math.max(...steps) - Math.min(...steps)).toBeLessThan(1e-6)
  })
})

describe('morph', () => {
  it('returns the exact originals at both ends', () => {
    const at = morph(CIRCLE, SQUARE)
    expect(at(0)).toBe(CIRCLE)
    expect(at(1)).toBe(SQUARE)
  })

  it('does not collapse on the way: a circle becoming a square keeps its size', () => {
    const { w, h } = bounds(morph(CIRCLE, SQUARE)(0.5))
    expect(w).toBeGreaterThan(19)
    expect(h).toBeGreaterThan(19)
  })

  it('ignores winding and starting point: the same square drawn backwards does not move', () => {
    const { points } = flatten(morph(SQUARE, 'M22 22H2V2H22Z')(0.5))[0]!
    for (const p of points)
      expect(Math.min(Math.abs(p.x - 2), Math.abs(p.x - 22), Math.abs(p.y - 2), Math.abs(p.y - 22))).toBeLessThan(0.35)
  })

  it('turns a rotated shape instead of shrinking it', () => {
    const bar = 'M2 11H22V13H2Z'
    const upright = 'M13 2V22H11V2Z'
    const points = flatten(morph(bar, upright)(0.5)).flatMap(s => s.points)
    const reach = Math.max(...points.map(p => Math.hypot(p.x - 12, p.y - 12)))
    expect(reach).toBeGreaterThan(9.5)
  })

  it('pairs a different number of outlines: the spare one grows out of its neighbour', () => {
    const at = morph(CHECK, CROSS)
    expect(flatten(at(0.5))).toHaveLength(2)
    expect(at(0.02)).not.toMatch(/NaN|Infinity/)
    expect(at(1)).toBe(CROSS)
  })

  it('folds a spare outline straight into its neighbour, without a sideways jump', () => {
    // Both bars cross in the middle: whatever is left of them stays centred there on the way.
    const centres = flatten(morph('M12 5V19M5 12H19', 'M5 12H19')(0.5)).map(({ points }) => ({
      x: (points[0]!.x + points.at(-1)!.x) / 2,
      y: (points[0]!.y + points.at(-1)!.y) / 2,
    }))
    const spot = flatten(morph('M8 5.5V18.5L18.5 12Z', 'M8.5 5.5V18.5M15.5 5.5V18.5')(0.5))[1]!.points
    expect(spot.every(p => Math.abs(p.x - spot[0]!.x) < 0.01)).toBe(true)
    // Halfway between the bar at 15.5 and the nearest point of the triangle, at about 16.
    expect(spot[0]!.x).toBeCloseTo(15.757, 2)
    expect(centres).toHaveLength(2)
    expect(centres[0]!.x).toBeCloseTo(12, 1)
  })

  it('accepts the overshoot of a spring', () => {
    expect(morph(CIRCLE, SQUARE)(1.08)).not.toMatch(/NaN/)
  })
})
