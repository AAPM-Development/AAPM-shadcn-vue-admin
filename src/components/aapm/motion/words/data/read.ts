/** Reading single values out of a picture: a calendar of days coloured by value, and the line that reads a chart. */
import { isCalm, play, staggerDelay } from '../play'
import { formatNumber } from './util'

type Stop = () => void

/** Sets attributes and returns the call that puts back what was there before. */
function lend(el: Element, attrs: Record<string, string | undefined>, force: string[] = []): Stop {
  const before = new Map<string, string | null>()
  for (const [name, value] of Object.entries(attrs)) {
    if (value === undefined || (el.hasAttribute(name) && !force.includes(name)))
      continue
    before.set(name, el.getAttribute(name))
    el.setAttribute(name, value)
  }
  return () => {
    for (const [name, value] of before) {
      if (value === null)
        el.removeAttribute(name)
      else
        el.setAttribute(name, value)
    }
  }
}

/* ---------- heatmap ---------- */

export interface HeatValue { value: number, label: string }
export interface HeatOptions {
  /** Name of the picture for a screen reader, when `el` has no `aria-label`. */
  label?: string
  /** The one token every cell is mixed from. Default `--primary`. */
  tone?: string
  /** What the line under the grid says while no day is read. */
  hint?: string
  /** `false` leaves out the line with the read-out and the scale. */
  legend?: boolean
  format?: (value: number) => string
}

/**
 * Fills `<div class="mw-heat">` with one cell per value, seven to a column (a week), each with its label
 * ("12 Des, 27.450 butir") and its share of the range in `--mw-v`. One cell is in the tab order; the arrows move by a
 * day or a week, Home and End go to the ends. The line under the grid names the day under the pointer or the focus,
 * next to a scale from the lowest to the highest value.
 */
export function heatmap(el: HTMLElement, values: HeatValue[], options: HeatOptions = {}): Stop {
  const format = options.format ?? formatNumber
  const hint = options.hint ?? 'Pilih satu hari'
  const figures = values.map(item => item.value).filter(Number.isFinite)
  const low = Math.min(...figures)
  const high = Math.max(...figures)
  const restore = lend(el, { 'role': 'group', 'aria-label': options.label })
  const tone = options.tone ? (options.tone.startsWith('--') ? `var(${options.tone})` : options.tone) : undefined

  const cells = values.map((item, i) => {
    const cell = document.createElement('span')
    cell.setAttribute('data-mw-cell', '')
    cell.setAttribute('role', 'img')
    cell.setAttribute('aria-label', item.label)
    cell.setAttribute('tabindex', i === values.length - 1 ? '0' : '-1')
    cell.style.setProperty('--mw-v', String(+(high > low ? (item.value - low) / (high - low) : 1).toFixed(3)))
    return cell
  })
  el.append(...cells)
  if (tone)
    el.style.setProperty('--mw-tone', tone)

  let readout: HTMLElement | undefined
  let foot: HTMLElement | undefined
  if (options.legend !== false) {
    foot = document.createElement('div')
    foot.className = 'mw-heat-foot'
    if (tone)
      foot.style.setProperty('--mw-tone', tone)
    readout = document.createElement('span')
    readout.setAttribute('data-mw-readout', '')
    readout.setAttribute('aria-hidden', 'true')
    readout.textContent = hint
    const scale = document.createElement('span')
    scale.setAttribute('data-mw-scale', '')
    scale.setAttribute('role', 'img')
    scale.setAttribute('aria-label', `Skala warna dari ${format(low)} sampai ${format(high)}`)
    const end = (text: string) => Object.assign(document.createElement('span'), { textContent: text })
    scale.append(end(format(low)), ...[0, 0.25, 0.5, 0.75, 1].map((v) => {
      const swatch = document.createElement('i')
      swatch.style.setProperty('--mw-v', String(v))
      return swatch
    }), end(format(high)))
    foot.append(readout, scale)
    el.after(foot)
  }

  let focus = cells.length - 1
  const indexOf = (target: EventTarget | null) => cells.indexOf(target as HTMLSpanElement)
  function read(index: number) {
    cells.forEach((cell, i) => cell.toggleAttribute('data-mw-active', i === index))
    if (readout)
      readout.textContent = values[index]?.label ?? hint
  }
  const over = (event: Event) => indexOf(event.target) >= 0 && read(indexOf(event.target))
  const out = () => read(indexOf(document.activeElement))
  const focusin = (event: Event) => {
    const index = indexOf(event.target)
    if (index < 0)
      return
    cells[focus]?.setAttribute('tabindex', '-1')
    focus = index
    cells[focus]!.setAttribute('tabindex', '0')
    read(index)
  }
  const keydown = (event: KeyboardEvent) => {
    const at = indexOf(event.target)
    if (at < 0)
      return
    const step = ({ ArrowDown: 1, ArrowUp: -1, ArrowRight: 7, ArrowLeft: -7, Home: -at, End: cells.length - 1 - at } as Record<string, number>)[event.key]
    if (step === undefined)
      return
    event.preventDefault()
    cells[Math.max(0, Math.min(cells.length - 1, at + step))]!.focus()
  }
  el.addEventListener('pointerover', over)
  el.addEventListener('pointerout', out)
  el.addEventListener('click', over)
  el.addEventListener('focusin', focusin)
  el.addEventListener('focusout', out)
  el.addEventListener('keydown', keydown)

  // A diagonal sweep from the first day: the last cell has arrived within 240 ms.
  const columns = Math.ceil(cells.length / 7)
  const runs = isCalm()
    ? [play(el, {}, { calm: 'in' })]
    : cells.map((cell, i) => play(cell, { opacity: [0, 1], transform: ['scale(0.5)', 'none'] }, { duration: 120, delay: staggerDelay(Math.floor(i / 7) + (i % 7), columns + 6) / 2 }))

  return () => {
    for (const run of runs)
      run.cancel()
    el.removeEventListener('pointerover', over)
    el.removeEventListener('pointerout', out)
    el.removeEventListener('click', over)
    el.removeEventListener('focusin', focusin)
    el.removeEventListener('focusout', out)
    el.removeEventListener('keydown', keydown)
    for (const cell of cells)
      cell.remove()
    foot?.remove()
    el.style.removeProperty('--mw-tone')
    if (!el.getAttribute('style'))
      el.removeAttribute('style')
    restore()
  }
}

/* ---------- crosshair ---------- */

export interface CrossPoint { x: number, y: number, label: string }
export interface CrossOptions {
  /** The space `x` and `y` are given in: the viewBox of the chart. Default 1 × 1, shares of the box. */
  width?: number
  height?: number
  /** Name of the chart for a screen reader, when `chart` has no `aria-label`. */
  label?: string
  /** The point being read, or -1 when the line has left. */
  onPoint?: (index: number) => void
}

/**
 * A reading line over a line chart. `chart` is the box around the drawing (`<div class="mw-crosshair">`): the pointer
 * moves the line to the nearest point, a finger drags it sideways while the page still scrolls up and down, and with
 * the focus on the chart the arrows step through the points (Home, End, Escape). The chart is exposed as a slider over
 * its points, so a screen reader reads each label as the line lands on it.
 */
export function crosshair(chart: HTMLElement, points: CrossPoint[], options: CrossOptions = {}): Stop {
  const width = options.width ?? 1
  const height = options.height ?? 1
  const count = points.length
  let index = Math.max(0, count - 1)
  let on = false

  const part = (name: string) => {
    const el = document.createElement('span')
    el.setAttribute(name, '')
    return el
  }
  const layer = part('data-mw-cross')
  layer.setAttribute('aria-hidden', 'true')
  const line = part('data-mw-cross-line')
  const dot = part('data-mw-cross-dot')
  const tip = part('data-mw-cross-tip')
  layer.append(line, dot, tip)
  chart.append(layer)
  const restore = lend(chart, {
    'tabindex': '0',
    'role': 'slider',
    'aria-label': options.label,
    'aria-valuemin': '1',
    'aria-valuemax': String(Math.max(1, count)),
    'aria-valuenow': String(index + 1),
    'aria-valuetext': points[index]?.label ?? '',
  }, ['aria-valuemin', 'aria-valuemax', 'aria-valuenow', 'aria-valuetext'])

  function show(next: number) {
    const point = points[next]
    if (!point)
      return
    const changed = next !== index || !on
    index = next
    const w = chart.clientWidth
    const h = chart.clientHeight
    const x = point.x / width * w
    const y = point.y / height * h
    tip.textContent = point.label
    const tw = tip.offsetWidth
    const th = tip.offsetHeight
    // The note stands beside the line, on the side that has room, and never leaves the chart.
    const side = x + 10 + tw > w ? x - 10 - tw : x + 10
    const tx = Math.max(0, Math.min(w - tw, side))
    const ty = Math.max(0, Math.min(h - th, y - th / 2))
    line.style.transform = `translateX(${+x.toFixed(1)}px)`
    dot.style.transform = `translate(${+x.toFixed(1)}px, ${+y.toFixed(1)}px)`
    tip.style.transform = `translate(${+tx.toFixed(1)}px, ${+ty.toFixed(1)}px)`
    if (!on) {
      void layer.offsetWidth // it appears where it is read, it does not fly in from the last place
      layer.setAttribute('data-mw-on', '')
      on = true
    }
    if (changed) {
      chart.setAttribute('aria-valuenow', String(index + 1))
      chart.setAttribute('aria-valuetext', point.label)
      options.onPoint?.(index)
    }
  }
  function hide() {
    if (!on)
      return
    on = false
    layer.removeAttribute('data-mw-on')
    options.onPoint?.(-1)
  }
  function nearest(clientX: number): number {
    const box = chart.getBoundingClientRect()
    const x = (clientX - box.left) / (box.width || 1) * width
    let best = 0
    for (let i = 1; i < count; i++) {
      if (Math.abs(points[i]!.x - x) < Math.abs(points[best]!.x - x))
        best = i
    }
    return best
  }
  const keyboard = () => {
    try {
      return chart.matches(':focus-visible')
    }
    catch {
      return document.activeElement === chart
    }
  }

  const move = (event: PointerEvent) => count && show(nearest(event.clientX))
  const leave = () => !keyboard() && hide()
  const focus = () => keyboard() && show(index)
  const keydown = (event: KeyboardEvent) => {
    if (event.target !== chart || !count)
      return
    if (event.key === 'Escape') {
      hide()
      return
    }
    const at = on ? index : index - Number(/^Arrow(?:Right|Up)$/.test(event.key)) + Number(/^Arrow(?:Left|Down)$/.test(event.key))
    const to = /^Arrow(?:Right|Up)$/.test(event.key) ? at + 1 : /^Arrow(?:Left|Down)$/.test(event.key) ? at - 1 : event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : undefined
    if (to === undefined)
      return
    event.preventDefault()
    show(Math.max(0, Math.min(count - 1, to)))
  }
  chart.addEventListener('pointermove', move)
  chart.addEventListener('pointerdown', move)
  chart.addEventListener('pointerleave', leave)
  chart.addEventListener('pointercancel', hide)
  chart.addEventListener('focus', focus)
  chart.addEventListener('blur', hide)
  chart.addEventListener('keydown', keydown)
  return () => {
    chart.removeEventListener('pointermove', move)
    chart.removeEventListener('pointerdown', move)
    chart.removeEventListener('pointerleave', leave)
    chart.removeEventListener('pointercancel', hide)
    chart.removeEventListener('focus', focus)
    chart.removeEventListener('blur', hide)
    chart.removeEventListener('keydown', keydown)
    layer.remove()
    restore()
  }
}
