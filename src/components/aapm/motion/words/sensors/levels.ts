import { countTo, formatNumber, svgEl } from '../data/util'
import { isCalm, play } from '../play'
import { refuse } from '../refuse'

const clamp = (value: number) => Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0))

/** The part `name` of a word, made the first time it is needed. */
function part(el: HTMLElement, name: string, make: () => Element): Element {
  const found = el.querySelector(`[data-mw-part="${name}"]`)
  if (found)
    return found
  const made = make()
  made.setAttribute('data-mw-part', name)
  made.setAttribute('aria-hidden', 'true')
  el.append(made)
  return made
}
function meter(el: HTMLElement, share: number, text: string) {
  const percent = String(Math.round(share * 100))
  for (const [name, value] of Object.entries({ 'role': 'meter', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': percent, 'aria-valuetext': text }))
    el.setAttribute(name, value)
}

const waves = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>()
export interface LevelOptions {
  /** Said to a screen reader and shown in `[data-mw-figure]` after the percentage: "3,2 ton". */
  detail?: string
  /** Under this share the content takes the warning tone. */
  low?: number
}
/**
 * How full a silo or a tank is. The content rises or sinks to the level; its surface moves only while it does, and for
 * a moment after, then lies flat. `[data-mw-figure]` inside shows the percentage.
 */
export function setLevel(el: HTMLElement, share: number, options: LevelOptions = {}): void {
  const { detail = '', low = 0.2 } = options
  const next = clamp(share)
  const before = Number(el.dataset.mwLevel ?? 0)
  part(el, 'fill', () => {
    const fill = document.createElement('span')
    const wave = svgEl('svg', { viewBox: '0 0 240 12', preserveAspectRatio: 'none' })
    // Two waves one after the other, twice as wide as the tank: moving by half of that is a seamless loop.
    wave.append(svgEl('path', { d: 'M0 6Q15 0 30 6T60 6T90 6T120 6T150 6T180 6T210 6T240 6V12H0Z' }))
    fill.append(wave)
    return fill
  })
  const figure = el.querySelector<HTMLElement>('[data-mw-figure]')
  const percent = Math.round(next * 100)
  el.dataset.mwLevel = String(next)
  el.style.setProperty('--mw-level', String(next))
  el.toggleAttribute('data-low', next < low)
  meter(el, next, `${percent}%${detail ? `, ${detail}` : ''}`)
  if (figure)
    countTo(figure, Math.round(before * 100), percent, 700, value => `${formatNumber(Math.round(value))}%`)
  if (before === next || isCalm())
    return
  clearTimeout(waves.get(el))
  el.setAttribute('data-mw-moving', '')
  waves.set(el, setTimeout(() => el.removeAttribute('data-mw-moving'), 1900))
}

/**
 * Four bars of reception, 0 to 4. The bars that come on rise one after another, those that go drop together, and no
 * reception at all shows a cross instead of four empty bars.
 */
export function setSignal(el: HTMLElement, level: number, options: { say?: (level: number) => string } = {}): void {
  const next = Math.max(0, Math.min(4, Math.round(level) || 0))
  const say = options.say ?? (value => value ? `Sinyal ${value} dari 4` : 'Tidak ada sinyal')
  const before = Number(el.dataset.level ?? 0)
  const bars = part(el, 'bars', () => {
    const box = document.createElement('span')
    box.append(...Array.from({ length: 4 }, () => document.createElement('i')))
    return box
  })
  part(el, 'none', () => {
    const cross = svgEl('svg', { viewBox: '0 0 10 10' })
    cross.append(svgEl('path', { d: 'M2 2l6 6M8 2l-6 6' }))
    return cross
  })
  ;[...bars.children].forEach((bar, i) => (bar as HTMLElement).style.setProperty('--mw-wait', `${i < next ? Math.max(0, i - before) * 50 : 0}ms`))
  ;[...bars.children].forEach((bar, i) => bar.toggleAttribute('data-mw-on', i < next))
  el.dataset.level = String(next)
  el.setAttribute('role', 'img')
  el.setAttribute('aria-label', say(next))
}

/**
 * The battery of a sensor, 0 to 1. Under 20 % it takes the danger tone; charging fades in a bolt and lets one band of
 * light cross each time the level rises.
 */
export function setBattery(el: HTMLElement, level: number, charging = false): void {
  const next = clamp(level)
  const before = Number(el.style.getPropertyValue('--mw-level') || -1)
  part(el, 'body', () => {
    const body = document.createElement('span')
    body.append(document.createElement('i'))
    return body
  })
  part(el, 'bolt', () => {
    const bolt = svgEl('svg', { viewBox: '0 0 12 16' })
    bolt.append(svgEl('path', { d: 'M7 1L2 9h3.5L5 15l5-8H6.5z' }))
    return bolt
  })
  const body = part(el, 'body', () => document.createElement('span'))
  el.style.setProperty('--mw-level', String(next))
  el.toggleAttribute('data-charging', charging)
  el.toggleAttribute('data-low', next < 0.2 && !charging)
  meter(el, next, `${Math.round(next * 100)}%${charging ? ', sedang diisi' : ''}`)
  if (!charging || next <= before || isCalm())
    return
  const light = document.createElement('b')
  body.append(light)
  void play(light, { transform: ['translateX(-100%)', 'translateX(100%)'] }, { duration: 420, ease: 'through' }).finished.then(() => light.remove())
}

const SHACKLE = 'M7 11V8a5 5 0 0 1 10 0v3'
/**
 * A padlock, for posted periods and locked records. Unlocking lifts the shackle and turns it aside, locking drops it
 * in. `[data-mw-label]` inside carries the state in words; without it the element is named instead.
 */
export function setLock(el: HTMLElement, locked: boolean, options: { labels?: { locked?: string, open?: string } } = {}): void {
  const text = locked ? options.labels?.locked ?? 'Terkunci' : options.labels?.open ?? 'Terbuka'
  const first = !el.dataset.mwLock
  if (first && !el.querySelector('svg')) {
    const svg = svgEl('svg', { 'viewBox': '0 0 24 24', 'aria-hidden': 'true' })
    svg.append(svgEl('path', { 'data-mw-shackle': '', 'd': SHACKLE }), svgEl('rect', { x: 5, y: 11, width: 14, height: 9.5, rx: 2.5 }), svgEl('path', { d: 'M12 14.75v2' }))
    el.prepend(svg)
  }
  const label = el.querySelector('[data-mw-label]')
  if (label)
    label.textContent = text
  else
    el.setAttribute('aria-label', text)
  const changed = !first && (el.dataset.mwLock === 'locked') !== locked
  el.dataset.mwLock = locked ? 'locked' : 'open'
  const body = el.querySelector('svg')
  if (changed && locked && body)
    play(body, { transform: ['none', 'translateY(1.5px)', 'none'] }, { duration: 160, ease: 'linear', delay: 130 })
}
/** Something locked was pressed: the padlock shakes its head once. Say why nearby; the shake alone explains nothing. */
export function denyLock(el: HTMLElement): void {
  refuse(el.querySelector('svg') ?? el, 3)
}
