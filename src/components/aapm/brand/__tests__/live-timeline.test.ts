import { describe, expect, it } from 'vitest'

import { LIVE_CYCLE, LIVE_LENGTH, liveTimeline } from '../live-timeline'

const MARK = { x: 40, y: -6, scale: 2.2 }
const tl = liveTimeline(MARK, { fills: 2, letters: 4, subs: 8 })
const at = (t: number) => tl.sample(t)
// Round to 6 decimals: float error from `clock % cycle` must not decide equality.
const round = <T>(v: T): T => JSON.parse(JSON.stringify(v, (_, x) => (typeof x === 'number' ? Math.round(x * 1e6) / 1e6 : x)))

describe('live lockup intro (erp.aapm.co.id)', () => {
  it('opens with the emblem large and centred, and everything else hidden', () => {
    const s = at(0)
    expect(s.icon).toMatchObject({ x: 40, y: -6, scale: 2.2, rotate: -12 })
    expect(s.fills.every(f => f.scale === 0.86)).toBe(true)
    expect(s.letters.every(l => l.opacity === 0)).toBe(true)
    expect(s.subs.every(l => l.opacity === 0)).toBe(true)
    expect(s.light).toMatchObject({ opacity: 0, xPercent: -120 })
  })

  it('settles the emblem into the lockup by 2.25s', () => {
    expect(at(1.1).icon.rotate).toBeCloseTo(0, 5)
    expect(at(2.25).icon.x).toBeCloseTo(0, 5)
    expect(at(2.25).icon.scale).toBeCloseTo(1, 5)
  })

  it('rises the letters one after another, the first one first', () => {
    const mid = at(1.6).letters
    expect(mid[0]!.opacity).toBeGreaterThan(0)
    expect(mid[3]!.opacity).toBe(0)
    expect(at(3).letters.every(l => l.opacity === 1)).toBe(true)
  })

  it('passes one light over the lockup between 3.25s and 4.43s', () => {
    expect(at(3.25).light.opacity).toBe(0)
    expect(at(3.5).light.opacity).toBeCloseTo(0.65, 5)
    expect(at(4.45).light.xPercent).toBeCloseTo(120, 5)
    expect(at(4.5).light.opacity).toBe(0)
  })

  it('holds the lockup at rest through the middle of the loop', () => {
    expect(at(10)).toEqual(at(5))
    expect(at(10).letters.every(l => l.opacity === 1)).toBe(true)
  })

  it('closes in reverse from 17s and ends with the emblem back at its large start', () => {
    const end = at(LIVE_LENGTH)
    expect(end.letters.every(l => l.opacity === 0)).toBe(true)
    expect(end.subs.every(l => l.opacity === 0)).toBe(true)
    expect(end.icon.x).toBeCloseTo(40, 5)
    expect(end.icon.scale).toBeCloseTo(2.2, 5)
    expect(end.icon.rotate).toBeCloseTo(-12, 5)
  })

  it('repeats after the 0.7s pause from the same start', () => {
    expect(LIVE_CYCLE).toBeCloseTo(19.7, 5)
    expect(round(at(LIVE_CYCLE + 0.2))).toEqual(round(at(0.2)))
    expect(round(at(LIVE_LENGTH + 0.3))).toEqual(round(at(LIVE_LENGTH)))
  })
})
