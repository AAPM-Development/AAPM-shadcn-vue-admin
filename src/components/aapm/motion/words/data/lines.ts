/** Lines that change: one range of a chart becoming another, and a line that grows with every reading. */
import type { Playing } from '../play'

import { DURATION, EASE, isCalm, play } from '../play'
import { DONE, easing, freshId, matrixOf, svgEl } from './util'

/* ---------- chart-morph ---------- */

export interface MorphLineOptions {
  /** The box the line is drawn in. Default: the viewBox of the path's svg. */
  width?: number
  height?: number
  /** A second path that gets the same line closed down to the bottom of the box. */
  area?: SVGPathElement
  /** The scale. Default: the lowest and highest of `values`. */
  min?: number
  max?: number
  /** Space kept free above and below the line. Default 4. */
  pad?: number
  duration?: number
}

/** A line as it is on screen: where its corners stand from left (0) to right (1), and how high. */
interface Shape { xs: number[], ys: number[] }
interface Morphing { shape: Shape, cancel?: () => void }
const lines = new WeakMap<SVGPathElement, Morphing>()

function heightAt({ xs, ys }: Shape, x: number): number {
  let i = 1
  while (i < xs.length - 1 && xs[i]! < x)
    i++
  const span = xs[i]! - xs[i - 1]!
  return span > 0 ? ys[i - 1]! + (ys[i]! - ys[i - 1]!) * Math.min(1, Math.max(0, (x - xs[i - 1]!) / span)) : ys[i]!
}

/**
 * Draws `values` as a line in `path`. The first call simply draws. Every later call lets the line on screen become the
 * new one: both are read at the corners of either, so a week can turn into a month and back without a corner jumping.
 * A call during a morph starts from the shape of that moment. Calm mode draws at once and fades the new line in.
 */
export function morphLine(path: SVGPathElement, values: number[], options: MorphLineOptions = {}): Playing {
  const box = path.ownerSVGElement?.viewBox?.baseVal
  const width = options.width ?? (box?.width || 100)
  const height = options.height ?? (box?.height || 40)
  const pad = options.pad ?? 4
  const low = options.min ?? Math.min(...values)
  const high = options.max ?? Math.max(...values)
  const series = values.length > 1 ? values : [values[0] ?? low, values[0] ?? low]
  const to: Shape = {
    xs: series.map((_, i) => i / (series.length - 1)),
    ys: series.map(value => (high > low ? pad + (1 - (value - low) / (high - low)) * (height - 2 * pad) : height / 2)),
  }
  const write = ({ xs, ys }: Shape) => {
    const d = xs.map((x, i) => `${i ? 'L' : 'M'}${+(x * width).toFixed(2)} ${+ys[i]!.toFixed(2)}`).join('')
    path.setAttribute('d', d)
    options.area?.setAttribute('d', `${d}L${width} ${height}L0 ${height}Z`)
  }

  const state = lines.get(path)
  state?.cancel?.()
  const next: Morphing = { shape: to }
  lines.set(path, next)
  if (!state || isCalm() || typeof requestAnimationFrame !== 'function') {
    write(to)
    if (!state)
      return DONE
    if (options.area)
      play(options.area, {}, { calm: 'in' })
    return play(path, {}, { calm: 'in' })
  }

  const from = state.shape
  const xs = [...new Set([...from.xs, ...to.xs].map(x => +x.toFixed(5)))].sort((a, b) => a - b)
  const start = xs.map(x => heightAt(from, x))
  const end = xs.map(x => heightAt(to, x))
  const ease = easing(EASE.emphasis)
  const time = options.duration ?? 320
  let frame = 0
  let began = 0
  let done!: () => void
  const finished = new Promise<void>(resolve => (done = resolve))
  const settle = (shape?: Shape) => {
    cancelAnimationFrame(frame)
    next.cancel = undefined
    if (shape) {
      next.shape = shape
      write(shape)
    }
    done()
  }
  const step = (now: number) => {
    began ||= now
    const t = (now - began) / time
    if (t >= 1 || !path.isConnected) {
      settle(to)
      return
    }
    const k = ease(t)
    next.shape = { xs, ys: start.map((y, i) => y + (end[i]! - y) * k) }
    write(next.shape)
    frame = requestAnimationFrame(step)
  }
  next.shape = { xs, ys: start }
  // Stopped where it is: whatever comes next continues from this shape.
  next.cancel = () => settle()
  frame = requestAnimationFrame(step)
  return { finished, cancel: () => next.cancel?.(), finish: () => next.cancel && settle(to) }
}

/* ---------- live-line ---------- */

export interface LiveLineOptions {
  /** Readings on screen. Default 30. */
  points?: number
  /** Milliseconds between two readings, until the line has measured it itself. Default 1000. */
  interval?: number
  /** The box the line is drawn in. Default: the viewBox of the svg. */
  width?: number
  height?: number
  /** A fixed scale. Without it the scale follows the readings on screen. */
  min?: number
  max?: number
  pad?: number
}

/**
 * A line that grows on the right with every `push(value)` and slides left one step in the time between two readings,
 * so it never stands still while data comes and never runs when none does. The newest reading carries a dot. When the
 * readings leave the scale, the scale eases to fit them. While the svg is off screen or the tab is hidden the
 * readings are only kept; back in view the line is drawn as it is now, without replaying what was missed. Calm mode
 * redraws in steps.
 */
export function liveLine(svg: SVGSVGElement, options: LiveLineOptions = {}): { push: (value: number) => void, stop: () => void } {
  const box = svg.viewBox?.baseVal
  const width = options.width ?? (box?.width || 240)
  const height = options.height ?? (box?.height || 80)
  const count = Math.max(2, options.points ?? 30)
  const pad = options.pad ?? 8
  const edge = width - 7 // the dot stands here, clear of the border
  const step = edge / (count - 1)

  const root = svgEl('g', { 'data-mw-live': '' })
  const clip = svgEl('clipPath', { id: freshId('mw-live') })
  clip.append(svgEl('rect', { x: 0, y: 0, width: edge, height }))
  const pane = svgEl('g', { 'clip-path': `url(#${clip.id})` })
  const scaleLine = svgEl('g')
  const scaleDot = svgEl('g')
  const slide = svgEl('g')
  const line = svgEl('path', { 'data-mw-line': '' })
  const dot = svgEl('path', { 'data-mw-dot': '' })
  slide.append(line)
  scaleLine.append(slide)
  pane.append(scaleLine)
  scaleDot.append(dot)
  root.append(clip, pane, scaleDot)
  svg.append(root)

  const values: number[] = []
  let domain: [number, number] | undefined
  let gap = Math.max(80, options.interval ?? 1000)
  let last = 0
  let stale = false
  let inView = true
  let gliding: Playing[] = []
  let scaling: Playing[] = []
  const resting = () => !inView || document.hidden
  const matrix = ([low, high]: [number, number]) => {
    const b = -(height - 2 * pad) / (high - low)
    return `matrix(1, 0, 0, ${+b.toFixed(5)}, 0, ${+(pad - b * high).toFixed(3)})`
  }

  /** Makes the scale hold every reading on screen. It moves only when one has left it, or when most of it is unused. */
  function fit(animate: boolean) {
    let low = Math.min(...values)
    let high = Math.max(...values)
    const span = high - low
    if (domain && low >= domain[0] && high <= domain[1] && (span >= (domain[1] - domain[0]) * 0.35 || options.min !== undefined || options.max !== undefined))
      return
    const room = (span || Math.abs(high) * 0.05 || 1) * 0.2
    low = options.min ?? low - room
    high = options.max ?? high + room
    if (high <= low)
      high = low + 1
    if (domain && domain[0] === low && domain[1] === high)
      return
    const to = matrix([low, high])
    let from = domain ? matrix(domain) : to
    if (scaling.length) {
      const { d, f } = matrixOf(scaleLine)
      if (d !== 1)
        from = `matrix(1, 0, 0, ${d}, 0, ${f})`
      for (const run of scaling)
        run.cancel()
    }
    domain = [low, high]
    scaleLine.style.transform = to
    scaleDot.style.transform = to
    const runs = (scaling = animate && from !== to ? [scaleLine, scaleDot].map(el => play(el, { transform: [from, to] }, { duration: DURATION.travel })) : [])
    void Promise.all(runs.map(run => run.finished)).then(() => scaling === runs && (scaling = []))
  }

  function draw() {
    const end = values.length - 1
    line.setAttribute('d', values.map((value, i) => `${i ? 'L' : 'M'}${+(edge - (end - i) * step).toFixed(2)} ${value}`).join(''))
    dot.setAttribute('d', end < 0 ? '' : `M${edge} ${values[end]}h0.01`)
  }

  function still() {
    for (const run of gliding)
      run.cancel()
    gliding = []
  }

  function push(value: number) {
    if (!Number.isFinite(value))
      return
    const now = performance.now()
    if (last)
      gap = Math.max(80, Math.min(10000, gap * 0.5 + (now - last) * 0.5))
    last = now
    const before = values.at(-1)
    values.push(value)
    while (values.length > count + 2)
      values.shift()
    if (resting()) {
      stale = true
      return
    }
    // What is left of the last glide is carried into this one: the line never jumps back.
    let offset = step
    let lift = before === undefined ? 0 : before - value
    if (gliding.length) {
      offset += Math.max(0, matrixOf(slide).e)
      lift += matrixOf(dot).f
      still()
    }
    fit(true)
    draw()
    if (before === undefined || isCalm())
      return
    const runs = (gliding = [
      play(slide, { transform: [`translateX(${+Math.min(offset, step * 2).toFixed(2)}px)`, 'none'] }, { duration: gap, ease: 'linear' }),
      play(dot, { transform: [`translateY(${lift}px)`, 'none'] }, { duration: gap, ease: 'linear' }),
    ])
    void Promise.all(runs.map(run => run.finished)).then(() => gliding === runs && (gliding = []))
  }

  /** Back in view: the line as it is now, at once. Out of view: nothing keeps running. */
  function wake() {
    if (resting()) {
      still()
      return
    }
    if (!stale)
      return
    stale = false
    for (const run of scaling)
      run.cancel()
    scaling = []
    fit(false)
    draw()
  }
  const watch = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver((entries) => {
        inView = entries.at(-1)?.isIntersecting ?? true
        wake()
      })
    : undefined
  watch?.observe(svg)
  document.addEventListener('visibilitychange', wake)

  return {
    push,
    stop() {
      watch?.disconnect()
      document.removeEventListener('visibilitychange', wake)
      still()
      for (const run of scaling)
        run.cancel()
      root.remove()
    },
  }
}
