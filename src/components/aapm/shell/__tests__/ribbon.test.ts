// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { RibbonState } from '../ribbon'

import { mountRibbon } from '../ribbon'

/** A WebGL that accepts everything and records the uniforms, so the behaviour around the drawing can be tested. */
function fakeGl() {
  const uniforms: Record<string, number[]> = {}
  const known: Record<string, unknown> = {
    getProgramParameter: () => true,
    getUniformLocation: (_: unknown, name: string) => name,
    getExtension: () => ({ loseContext: known.lost }),
    lost: vi.fn(),
    uniform1f: (name: string, ...v: number[]) => (uniforms[name] = v),
    uniform2f: (name: string, ...v: number[]) => (uniforms[name] = v),
    uniform3f: (name: string, ...v: number[]) => (uniforms[name] = v),
    drawArrays: vi.fn(),
  }
  return { uniforms, draws: known.drawArrays as ReturnType<typeof vi.fn>, lost: known.lost as ReturnType<typeof vi.fn>, gl: new Proxy(known, { get: (o, k: string) => o[k] ?? (/^[A-Z_\d]+$/.test(k) ? 1 : () => ({})) }) }
}

let reduced = false
let seen: (entries: { isIntersecting: boolean }[]) => void
let states: RibbonState[]
let made: ReturnType<typeof fakeGl>
let stop = () => {}

function mount(gl: unknown = made.gl) {
  const canvas = document.createElement('canvas')
  Object.defineProperties(canvas, { clientWidth: { value: 800 }, clientHeight: { value: 600 } })
  canvas.getContext = (() => gl) as never
  document.body.append(canvas)
  const ribbon = mountRibbon(canvas, { onState: s => states.push(s) })
  stop = ribbon.stop
  return { canvas, ribbon }
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] })
  reduced = false
  states = []
  made = fakeGl()
  sessionStorage.clear()
  vi.stubGlobal('matchMedia', () => Object.defineProperty(new EventTarget(), 'matches', { get: () => reduced }))
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect() {}
  })
  vi.stubGlobal('IntersectionObserver', class {
    constructor(run: typeof seen) {
      seen = run
    }

    observe() {}
    disconnect() {}
  })
})
afterEach(() => {
  stop()
  stop = () => {}
  document.body.replaceChildren()
  delete document.documentElement.dataset.aapmAnimation
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('brand ribbon', () => {
  it('leaves the plain ground without WebGL and says so', () => {
    const { ribbon } = mount(null)
    expect(states).toEqual(['none'])
    expect(() => ribbon.busy(true)).not.toThrow()
  })

  it('unrolls once and falls asleep when nobody touches the page', () => {
    mount()
    vi.advanceTimersByTime(3000)
    expect(states.at(-1)).toBe('moving')
    expect(made.uniforms.shown![0]).toBeCloseTo(1.25, 2)
    vi.advanceTimersByTime(30_000)
    expect(states.at(-1)).toBe('resting')
    const { length } = made.draws.mock.calls
    vi.advanceTimersByTime(5000)
    expect(made.draws.mock.calls).toHaveLength(length)
    window.dispatchEvent(new Event('keydown'))
    vi.advanceTimersByTime(500)
    expect(states.at(-1)).toBe('moving')
  })

  it('shows a wait: light runs along the ribbon, and it never sleeps meanwhile', () => {
    const { ribbon } = mount()
    vi.advanceTimersByTime(1000)
    expect(made.uniforms.rush![0]).toBe(0)
    ribbon.busy(true)
    vi.advanceTimersByTime(40_000)
    expect(states.at(-1)).toBe('moving')
    expect(made.uniforms.rush![0]).toBeGreaterThan(0.95)
    ribbon.busy(false)
    vi.advanceTimersByTime(3000)
    expect(made.uniforms.rush![0]).toBeLessThan(0.01)
  })

  it.each([
    ['paused', (r: ReturnType<typeof mount>) => r.ribbon.pause(true)],
    ['off screen', () => seen([{ isIntersecting: false }])],
  ])('draws one complete still picture when %s', (_, act) => {
    act(mount())
    expect(states.at(-1)).toBe('still')
    expect(made.uniforms.shown![0]).toBe(1.25)
    const { length } = made.draws.mock.calls
    vi.advanceTimersByTime(2000)
    expect(made.draws.mock.calls).toHaveLength(length)
  })

  it('stands still under reduced motion and with the animation switch off', () => {
    reduced = true
    mount()
    expect(states).toEqual(['still'])
    stop()
    reduced = false
    states = []
    document.documentElement.dataset.aapmAnimation = 'off'
    mount()
    expect(states).toEqual(['still'])
  })

  it('goes on where the last page stopped instead of unrolling again', () => {
    mount()
    vi.advanceTimersByTime(4000)
    const [clock] = made.uniforms.t!
    stop()
    made = fakeGl()
    mount()
    vi.advanceTimersByTime(80)
    expect(made.uniforms.shown![0]).toBe(1.25)
    expect(made.uniforms.t![0]).toBeGreaterThanOrEqual(clock!)
  })

  it('gives its WebGL back when the canvas is gone, not while the same canvas may be mounted again', () => {
    const { canvas, ribbon } = mount()
    ribbon.stop()
    vi.advanceTimersByTime(10)
    expect(made.lost).not.toHaveBeenCalled()
    ribbon.stop()
    canvas.remove()
    vi.advanceTimersByTime(10)
    expect(made.lost).toHaveBeenCalledOnce()
  })
})
