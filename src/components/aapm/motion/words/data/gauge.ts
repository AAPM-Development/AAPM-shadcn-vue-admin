/** Two measures against a scale: the half-circle gauge with its needle, and the bar that is read against a target. */
import type { Playing } from '../play'

import { EASE, play } from '../play'
import { countTo, formatNumber, matrixOf, svgEl } from './util'

export interface GaugeZone { /** The zone ends at this value. */ to: number, /** A token (`--success`) or any CSS colour. */ tone: string, /** Read out with the value: "normal", "terlalu panas". */ label?: string }
export interface GaugeOptions {
  min?: number
  max?: number
  /** Zones from low to high. The arc takes the tone of the zone the value is in. */
  zones?: GaugeZone[]
  format?: (value: number) => string
  /** Written after the figure: " °C", "%". */
  unit?: string
}

const CX = 60
const CY = 60
const TIME = 420
const tone = (name: string) => (name.startsWith('--') ? `var(${name})` : name)
const clamp = (t: number, low = 0, high = 1) => Math.max(low, Math.min(high, t))
/** An arc of the half circle between two shares of the scale, left to right over the top. */
function arc(radius: number, from: number, to: number): string {
  const point = (t: number) => `${+(CX - radius * Math.cos(Math.PI * t)).toFixed(2)} ${+(CY - radius * Math.sin(Math.PI * t)).toFixed(2)}`
  return `M${point(from)}A${radius} ${radius} 0 0 1 ${point(to)}`
}

interface GaugeState { t: number, value: number, runs: Playing[] }
const gauges = new WeakMap<HTMLElement, GaugeState>()

/**
 * Sets a gauge. The first call draws it inside `el` (`<div class="mw-gauge">`), every call turns the needle and fills
 * the arc from where they are on screen to the value, with one small overshoot, while the figure rolls. `el` becomes a
 * `role="meter"`. There is nothing to stop: the animation ends by itself and the gauge is the element's content.
 */
export function gauge(el: HTMLElement, value: number, options: GaugeOptions = {}): void {
  const min = options.min ?? 0
  const max = options.max ?? 100
  const format = (n: number) => `${(options.format ?? formatNumber)(n)}${options.unit ?? ''}`
  const share = (n: number) => clamp((n - min) / (max - min || 1))

  let svg = el.querySelector<SVGSVGElement>(':scope > svg[data-mw-gauge]')
  if (!svg) {
    svg = svgEl('svg', { 'data-mw-gauge': '', 'viewBox': '0 0 120 68', 'aria-hidden': 'true' })
    const needle = svgEl('g', { 'data-mw-needle': '' })
    needle.append(svgEl('path', { d: `M${CX - 36} ${CY}L${CX} ${CY - 3}L${CX + 5} ${CY}L${CX} ${CY + 3}Z` }), svgEl('circle', { cx: CX, cy: CY, r: 4.5 }))
    svg.append(svgEl('path', { 'data-mw-track': '', 'd': arc(42, 0, 1) }), svgEl('path', { 'data-mw-fill': '', 'd': arc(42, 0, 1), 'pathLength': 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 }), needle)
    el.prepend(svg)
  }
  const needle = svg.querySelector<SVGGElement>('[data-mw-needle]')!
  const fill = svg.querySelector<SVGPathElement>('[data-mw-fill]')!
  let figure = el.querySelector<HTMLElement>('[data-mw-figure]')
  if (!figure) {
    figure = document.createElement('span')
    figure.setAttribute('data-mw-figure', '')
    figure.setAttribute('aria-hidden', 'true')
    el.append(figure)
  }

  const zones = options.zones
  if (zones) {
    for (const old of svg.querySelectorAll('[data-mw-zone]'))
      old.remove()
    let from = 0
    for (const zone of zones) {
      const to = share(zone.to)
      // A hair of space between zones, so two tones never touch.
      const band = svgEl('path', { 'data-mw-zone': '', 'd': arc(52, Math.min(to, from + (from ? 0.012 : 0)), to) })
      band.style.stroke = tone(zone.tone)
      needle.before(band)
      from = to
    }
  }
  const zone = zones?.find(z => value <= z.to) ?? zones?.at(-1)

  const state = gauges.get(el)
  const t = share(value)
  // Where the needle and the arc are on screen: a new value starts there, not where the last one was going.
  let from = state?.t ?? 0
  let filled = from
  if (state?.runs.length) {
    const { a, b } = matrixOf(needle)
    const degrees = Math.atan2(b, a) * 180 / Math.PI
    from = (degrees < -90 ? degrees + 360 : degrees) / 180
    const offset = Number.parseFloat(getComputedStyle(fill).strokeDashoffset)
    filled = Number.isFinite(offset) ? 1 - offset : from
    for (const run of state.runs)
      run.cancel()
  }

  needle.style.transform = `rotate(${+(t * 180).toFixed(2)}deg)`
  fill.setAttribute('stroke-dashoffset', String(+(1 - t).toFixed(4)))
  fill.style.stroke = zone ? tone(zone.tone) : ''
  if (!el.hasAttribute('role'))
    el.setAttribute('role', 'meter')
  el.setAttribute('aria-valuemin', String(min))
  el.setAttribute('aria-valuemax', String(max))
  el.setAttribute('aria-valuenow', String(value))
  el.setAttribute('aria-valuetext', zone?.label ? `${format(value)}, ${zone.label}` : format(value))

  const runs: Playing[] = []
  if (Math.abs(from - t) > 0.002) {
    const past = t + (t - from) * 0.07
    const turn = (share: number) => `rotate(${+(share * 180).toFixed(2)}deg)`
    runs.push(
      play(needle, [{ transform: turn(from), easing: EASE.out }, { transform: turn(clamp(past, -0.02, 1.02)), offset: 0.6, easing: 'ease-in-out' }, { transform: turn(t) }], { duration: TIME, ease: 'linear', calm: 'in' }),
      play(fill, [{ strokeDashoffset: 1 - filled, easing: EASE.out }, { strokeDashoffset: 1 - clamp(past), offset: 0.6, easing: 'ease-in-out' }, { strokeDashoffset: 1 - t }], { duration: TIME, ease: 'linear' }),
    )
  }
  const next: GaugeState = { t, value, runs }
  gauges.set(el, next)
  void Promise.all(runs.map(run => run.finished)).then(() => next.runs === runs && (next.runs = []))
  countTo(figure, state?.value ?? min, value, TIME, format)
}

const PERCENT = new Intl.NumberFormat('id-ID', { style: 'percent', maximumFractionDigits: 1 })

/**
 * Sets a bullet bar (`<div class="mw-bullet">`): `value` and `target` are shares from 0 to 1. The bar glides to the
 * value and the tick to the target (CSS, from where they are); the tone is the warning one under the target and the
 * success one on or over it. The element becomes a `role="meter"` that reads "82% dari target 90%".
 */
export function setBullet(el: HTMLElement, value: number, target: number, say: (value: string, target: string) => string = (v, t) => `${v} dari target ${t}`): void {
  el.style.setProperty('--mw-value', String(+clamp(value).toFixed(4)))
  el.style.setProperty('--mw-target', String(+clamp(target).toFixed(4)))
  el.toggleAttribute('data-mw-met', value >= target)
  if (!el.hasAttribute('role'))
    el.setAttribute('role', 'meter')
  el.setAttribute('aria-valuemin', '0')
  el.setAttribute('aria-valuemax', '100')
  el.setAttribute('aria-valuenow', String(Math.round(value * 1000) / 10))
  el.setAttribute('aria-valuetext', say(PERCENT.format(value), PERCENT.format(target)))
}
