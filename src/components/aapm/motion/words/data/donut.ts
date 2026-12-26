/** Donut: shares of a whole that sweep in once, can be read one by one, and glide when the figures change. */
import type { Playing } from '../play'

import { spoken } from '../aria'
import { DURATION, isCalm, play } from '../play'
import { formatNumber, freshId, svgEl } from './util'

export interface DonutValue { value: number, label: string, /** A token (`--chart-2`) or any CSS colour. */ tone?: string }
export interface DonutOptions {
  /** Name of the chart for a screen reader, when the svg has no `aria-label` of its own. */
  label?: string
  /** The caption in the centre while no segment is read. Default "Total". */
  total?: string
  format?: (value: number) => string
  /** Width of the ring and the gap between segments, in the 100-unit box the donut draws in. */
  thickness?: number
  gap?: number
}

const PERCENT = new Intl.NumberFormat('id-ID', { style: 'percent', maximumFractionDigits: 1 })
const TONES = ['--chart-1', '--chart-2', '--chart-3', '--chart-4', '--chart-5']
const dash = (length: number) => `${+length.toFixed(3)} ${+(100 - length).toFixed(3)}`

/**
 * Draws into an empty `<svg class="mw-donut">` (the word sets `viewBox="0 0 100 100"`). Segments are focusable: Tab
 * reaches the donut, the arrows walk round it, and the centre names the segment under the pointer or the focus.
 * A hidden list after the svg carries every figure.
 */
export function donut(svg: SVGSVGElement, values: DonutValue[], options: DonutOptions = {}): { update: (values: DonutValue[]) => void, stop: () => void } {
  const thickness = options.thickness ?? 12
  const gap = options.gap ?? 1
  const format = options.format ?? formatNumber
  const radius = 50 - thickness / 2 - 4 // room for the segment that steps forward
  const found = { role: svg.getAttribute('role'), label: svg.getAttribute('aria-label'), box: svg.getAttribute('viewBox') }
  svg.setAttribute('viewBox', '0 0 100 100')
  if (!found.role)
    svg.setAttribute('role', 'group')
  if (!found.label && options.label)
    svg.setAttribute('aria-label', options.label)

  const group = svgEl('g', { 'data-mw-donut': '' })
  const ring = svgEl('g', { transform: 'rotate(-90 50 50)' })
  const track = svgEl('circle', { 'cx': 50, 'cy': 50, 'r': radius, 'stroke-width': thickness, 'data-mw-track': '', 'aria-hidden': 'true' })
  const caption = svgEl('text', { 'x': 50, 'y': 46, 'text-anchor': 'middle', 'data-mw-caption': '', 'aria-hidden': 'true' })
  const figure = svgEl('text', { 'x': 50, 'y': 59, 'text-anchor': 'middle', 'data-mw-figure': '', 'aria-hidden': 'true' })
  ring.append(track)
  group.append(ring, caption, figure)
  const list = document.createElement('ul')
  list.style.cssText = spoken().style.cssText
  svg.append(group)
  svg.after(list)

  let data: DonutValue[] = []
  const segments: SVGCircleElement[] = []
  /** What each segment shows at rest: its length and where it starts, in hundredths of the ring. */
  let shape: [length: number, start: number][] = []
  const runs = new Map<SVGCircleElement, Playing>()
  let focus = 0
  let reading = -1
  let entrance: Playing | undefined

  const total = () => data.reduce((sum, item) => sum + Math.max(0, item.value), 0)
  const share = (item: DonutValue) => (total() ? Math.max(0, item.value) / total() : 0)

  function centre() {
    const item = data[reading]
    caption.textContent = item ? item.label : (options.total ?? 'Total')
    figure.textContent = item ? PERCENT.format(share(item)) : format(total())
    group.toggleAttribute('data-mw-reading', !!item)
    segments.forEach((segment, i) => segment.toggleAttribute('data-mw-active', i === reading))
  }
  function read(index: number) {
    if (index === reading)
      return
    reading = index
    centre()
  }

  /** Where a segment is on screen right now: mid-glide it is between two shapes. */
  function seen(segment: SVGCircleElement, i: number): [number, number] {
    const rest = shape[i] ?? [0, 0]
    if (!runs.has(segment))
      return rest
    const style = getComputedStyle(segment)
    const length = Number.parseFloat(style.strokeDasharray)
    const start = -Number.parseFloat(style.strokeDashoffset)
    return Number.isFinite(length) && Number.isFinite(start) ? [length, start] : rest
  }

  function draw(next: DonutValue[], glide: boolean) {
    data = next
    while (segments.length > data.length) {
      const gone = segments.pop()!
      runs.get(gone)?.cancel()
      runs.delete(gone)
      gone.remove()
    }
    focus = Math.min(focus, Math.max(0, data.length - 1))
    if (reading >= data.length)
      reading = -1
    let start = 0
    const several = data.filter(item => item.value > 0).length > 1
    const from = segments.map(seen)
    list.replaceChildren()
    data.forEach((item, i) => {
      const part = share(item) * 100
      const length = Math.max(0, part - (several ? gap : 0))
      let segment = segments[i]
      if (!segment) {
        segment = svgEl('circle', { 'cx': 50, 'cy': 50, 'r': radius, 'pathLength': 100, 'stroke-width': thickness, 'role': 'img', 'data-mw-segment': '' })
        segments.push(segment)
        ring.append(segment)
        from[i] = [0, start]
      }
      const tone = item.tone ?? TONES[i % TONES.length]!
      segment.style.stroke = tone.startsWith('--') ? `var(${tone})` : tone
      const text = `${item.label}, ${format(item.value)}, ${PERCENT.format(share(item))}`
      segment.setAttribute('aria-label', text)
      segment.setAttribute('tabindex', i === focus ? '0' : '-1')
      segment.setAttribute('stroke-dasharray', dash(length))
      segment.setAttribute('stroke-dashoffset', String(+(-start).toFixed(3)))
      list.append(Object.assign(document.createElement('li'), { textContent: text }))
      runs.get(segment)?.cancel()
      runs.delete(segment)
      const [oldLength, oldStart] = from[i]!
      if (glide && (Math.abs(oldLength - length) > 0.05 || Math.abs(oldStart - start) > 0.05)) {
        const run = play(segment, { strokeDasharray: [dash(oldLength), dash(length)], strokeDashoffset: [-oldStart, -start] }, { duration: DURATION.travel, ease: 'emphasis' })
        runs.set(segment, run)
        void run.finished.then(() => runs.get(segment!) === run && runs.delete(segment!))
      }
      shape[i] = [length, start]
      start += part
    })
    shape = shape.slice(0, data.length)
    centre()
  }

  const indexOf = (target: EventTarget | null) => segments.indexOf(target as SVGCircleElement)
  const focused = () => indexOf(document.activeElement)
  const over = (event: Event) => indexOf(event.target) >= 0 && read(indexOf(event.target))
  const out = () => read(focused())
  const focusin = (event: Event) => {
    const index = indexOf(event.target)
    if (index < 0)
      return
    segments[focus]?.setAttribute('tabindex', '-1')
    focus = index
    segments[focus]!.setAttribute('tabindex', '0')
    read(index)
  }
  const keydown = (event: KeyboardEvent) => {
    const at = indexOf(event.target)
    const count = segments.length
    if (at < 0 || !count)
      return
    const to = /^Arrow(?:Right|Down)$/.test(event.key) ? (at + 1) % count : /^Arrow(?:Left|Up)$/.test(event.key) ? (at - 1 + count) % count : event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : -1
    if (to < 0)
      return
    event.preventDefault()
    segments[to]!.focus()
  }
  group.addEventListener('pointerover', over)
  group.addEventListener('pointerout', out)
  group.addEventListener('click', over) // a tap, where focus does not follow the finger
  group.addEventListener('focusin', focusin)
  group.addEventListener('focusout', out)
  group.addEventListener('keydown', keydown)

  draw(values, false)
  if (isCalm()) {
    entrance = play(group, {}, { calm: 'in' })
  }
  else if (typeof svg.animate === 'function') {
    // One wide stroke in a mask uncovers the ring clockwise: the segments appear one after another in a single sweep.
    const mask = svgEl('mask', { id: freshId('mw-donut'), maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 100, height: 100 })
    const sweep = svgEl('circle', { 'cx': 50, 'cy': 50, 'r': radius, 'pathLength': 1, 'fill': 'none', 'stroke': 'white', 'stroke-width': thickness + 8, 'stroke-dasharray': '1 1' })
    mask.append(sweep)
    group.prepend(mask)
    ring.setAttribute('mask', `url(#${mask.id})`)
    entrance = play(sweep, { strokeDashoffset: [1, 0] }, { duration: 400, ease: 'out', fill: 'both' })
    void entrance.finished.then(() => {
      ring.removeAttribute('mask')
      mask.remove()
    })
  }

  return {
    update: next => draw(next, true),
    stop() {
      entrance?.cancel()
      for (const run of runs.values())
        run.cancel()
      runs.clear()
      group.remove()
      list.remove()
      for (const [name, value] of [['role', found.role], ['aria-label', found.label], ['viewBox', found.box]] as const) {
        if (value === null)
          svg.removeAttribute(name)
        else
          svg.setAttribute(name, value)
      }
    },
  }
}
