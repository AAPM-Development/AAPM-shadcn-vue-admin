import type { Playing } from '../play'

import { svgEl } from '../data/util'
import { DURATION, isCalm, play } from '../play'
import { onView } from '../seen'
import { claim, keep } from '../surfaces/shared'
import { marker } from '../wayfinding/shared'

type Stop = () => void

/**
 * Something is being recorded: a dot that breathes, and the time since the start read from the clock, so a tab that
 * slept shows the right time when it comes back. `data-since` (ms or a date) starts it earlier. The breathing rests
 * while nobody can see it.
 */
export function recording(el: HTMLElement): Stop {
  claim(el, 'recording')
  const marks = marker()
  const since = el.dataset.since
  const start = since ? (/^\d+$/.test(since) ? Number(since) : Date.parse(since)) : Date.now()
  const found = el.querySelector<HTMLElement>('[data-mw-time]')
  const time = found ?? document.createElement('span')
  const own = time.textContent
  if (!found)
    el.append(time)
  let timer: ReturnType<typeof setTimeout> | undefined
  const two = (n: number) => String(n).padStart(2, '0')
  /** Writes the time and says how long until the next second. */
  function show(): number {
    const ms = Math.max(0, Date.now() - start)
    const all = Math.floor(ms / 1000)
    const hours = Math.floor(all / 3600)
    time.textContent = `${hours ? `${hours}:` : ''}${two(Math.floor(all / 60) % 60)}:${two(all % 60)}`
    return 1000 - ms % 1000 + 5
  }
  function tick() {
    timer = setTimeout(tick, show())
  }
  // A timer is not read out every second: that is what the role is for.
  marks.set(time, 'role', 'timer')
  const watch = onView(el, (visible) => {
    clearTimeout(timer)
    marks.set(el, 'data-mw-rest', visible ? null : '')
    if (visible)
      tick()
  })
  // Only the clock in `onView` runs on; this is for a page that opens with it out of view.
  show()
  return keep(el, 'recording', () => {
    clearTimeout(timer)
    watch()
    marks.restore()
    if (found)
      found.textContent = own
    else
      time.remove()
  })
}

/**
 * Five bars that follow how loud something is, from an `AnalyserNode` or any function that answers 0 to 1. It reads
 * only while it can be seen, rises fast and falls slowly as a level meter does, and lies flat in silence. Calm: the
 * bars stand still and grow stronger or fainter.
 */
export function voiceLevel(el: HTMLElement, source: AnalyserNode | (() => number)): Stop {
  claim(el, 'voice-level')
  const added = Array.from({ length: Math.max(0, 5 - el.children.length) }, () => document.createElement('i'))
  el.append(...added)
  const bars = [...el.children] as HTMLElement[]
  const weight = [0.55, 0.85, 1, 0.8, 0.5]
  const marks = marker()
  if (!el.hasAttribute('role'))
    marks.set(el, 'aria-hidden', 'true')
  let data: Uint8Array<ArrayBuffer> | undefined
  const loud = () => {
    if (typeof source === 'function')
      return source()
    data ??= new Uint8Array(source.fftSize)
    source.getByteTimeDomainData(data)
    let sum = 0
    for (const value of data)
      sum += ((value - 128) / 128) ** 2
    return Math.sqrt(sum / data.length) * 3
  }
  let frame = 0
  let level = 0
  let shown = -1
  function step(now: number) {
    frame = requestAnimationFrame(step)
    const next = Math.max(0, Math.min(1, loud() || 0))
    level += (next - level) * (next > level ? 0.45 : 0.14)
    if (level < 0.012)
      level = 0
    if (level === 0 && shown === 0)
      return
    shown = level
    const calm = isCalm()
    bars.forEach((bar, i) => {
      // A slow drift of its own keeps five bars of one number from moving as one block.
      const own = weight[i % 5]! * (0.82 + 0.18 * Math.sin(now / 130 + i * 1.9))
      bar.style.transform = `scaleY(${(calm ? 0.45 : 0.12 + level * own * 0.88).toFixed(3)})`
      bar.style.opacity = calm ? (0.3 + level * 0.7).toFixed(2) : ''
    })
  }
  const watch = onView(el, (visible) => {
    cancelAnimationFrame(frame)
    if (visible)
      frame = requestAnimationFrame(step)
  })
  return keep(el, 'voice-level', () => {
    watch()
    cancelAnimationFrame(frame)
    bars.forEach((bar) => {
      bar.style.transform = ''
      bar.style.opacity = ''
    })
    added.forEach(bar => bar.remove())
    marks.restore()
  })
}

const STAR = 'M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z'
export interface FavoriteOptions {
  labels?: { on?: string, off?: string }
}
/**
 * A star that is switched on and off. On: it fills with a pop and six short rays leave once. Off: it just empties. The
 * button keeps `aria-pressed`; its name says what it is about and does not change.
 */
export function favorite(button: HTMLElement, onChange?: (on: boolean) => void, options: FavoriteOptions = {}): Stop {
  claim(button, 'favorite')
  const marks = marker()
  let star = button.querySelector<SVGElement>('svg')
  const made = !star
  if (!star) {
    star = svgEl('svg', { 'viewBox': '0 0 24 24', 'aria-hidden': 'true' })
    star.append(svgEl('path', { d: STAR }))
    button.prepend(star)
  }
  const label = button.querySelector('[data-mw-label]')
  const own = label?.textContent ?? ''
  let runs: Playing[] = []
  let rays: SVGElement | undefined
  const isOn = () => button.getAttribute('aria-pressed') === 'true'
  function say() {
    if (label)
      label.textContent = isOn() ? options.labels?.on ?? 'Favorit' : options.labels?.off ?? 'Tandai'
  }
  const press = () => {
    const on = !isOn()
    marks.set(button, 'aria-pressed', String(on))
    say()
    runs.forEach(run => run.cancel())
    rays?.remove()
    if (on) {
      runs = [play(star!, { transform: ['scale(0.6)', 'none'] }, { spring: 'pop' })]
      if (!isCalm()) {
        const burst = rays = svgEl('svg', { 'viewBox': '-20 -20 40 40', 'aria-hidden': 'true', 'class': 'mw-fav-rays' })
        const lines = Array.from({ length: 6 }, (_, i) => {
          const turn = i * 60 * Math.PI / 180
          return svgEl('path', { d: `M${(Math.sin(turn) * 11).toFixed(1)} ${(-Math.cos(turn) * 11).toFixed(1)}L${(Math.sin(turn) * 18).toFixed(1)} ${(-Math.cos(turn) * 18).toFixed(1)}`, pathLength: 1 })
        })
        burst.append(...lines)
        star!.after(burst)
        const out = lines.map(line => play(line, [{ strokeDasharray: '0 1', strokeDashoffset: 0, opacity: 1 }, { strokeDasharray: '0.7 1', strokeDashoffset: -0.2, opacity: 1, offset: 0.45 }, { strokeDasharray: '0 1', strokeDashoffset: -1, opacity: 0 }], { duration: 400, delay: 60 }))
        runs.push(...out)
        void Promise.all(out.map(run => run.finished)).then(() => burst.remove())
      }
    }
    else {
      runs = [play(star!, { opacity: [0.5, 1] }, { duration: DURATION.exit, ease: 'linear' })]
    }
    onChange?.(on)
  }
  if (!button.hasAttribute('aria-pressed'))
    marks.set(button, 'aria-pressed', 'false')
  if (!label && !button.hasAttribute('aria-label') && !button.textContent?.trim())
    marks.set(button, 'aria-label', options.labels?.on ?? 'Favorit')
  say()
  button.addEventListener('click', press)
  return keep(button, 'favorite', () => {
    button.removeEventListener('click', press)
    runs.forEach(run => run.cancel())
    rays?.remove()
    if (made)
      star!.remove()
    if (label)
      label.textContent = own
    marks.restore()
  })
}

export interface HeartbeatOptions {
  /** Silent for this long, in ms: the dot goes grey and says since when. */
  staleAfter?: number
  locale?: string
  labels?: { live?: string, stale?: (ago: string) => string }
}
/**
 * The sign of life of a sensor. `beat()` on every reading sends one ring from the dot; readings in quick succession
 * share it. When none came for a while the dot goes grey and `[data-mw-beat-text]` says how long it has been.
 */
export function heartbeat(el: HTMLElement, options: HeartbeatOptions = {}): { beat: () => void, stop: Stop } {
  claim(el, 'heartbeat')
  const { staleAfter = 5 * 60_000, locale = 'id-ID' } = options
  const { live = 'Aktif', stale = (ago: string) => `Terakhir ${ago}` } = options.labels ?? {}
  const text = el.querySelector<HTMLElement>('[data-mw-beat-text]')
  const own = text?.textContent ?? ''
  const relative = new Intl.RelativeTimeFormat(locale)
  let last = Date.now()
  let timer: ReturnType<typeof setTimeout> | undefined
  let ring: HTMLElement | undefined
  let run: Playing | undefined
  function look() {
    const age = Date.now() - last
    clearTimeout(timer)
    const old = age >= staleAfter
    el.dataset.mwBeat = old ? 'stale' : 'live'
    if (text) {
      const seconds = Math.round(age / 1000)
      const ago = seconds < 60 ? relative.format(-seconds, 'second') : seconds < 3600 ? relative.format(-Math.floor(seconds / 60), 'minute') : relative.format(-Math.floor(seconds / 3600), 'hour')
      const next = old ? stale(ago.replace(' yang lalu', ' lalu')) : live
      if (text.textContent !== next)
        text.textContent = next
    }
    timer = setTimeout(look, old ? 60_000 : staleAfter - age + 20)
  }
  look()
  return {
    beat() {
      last = Date.now()
      look()
      if (run)
        return
      const dot = el.querySelector('[data-mw-dot]') ?? el
      ring ??= Object.assign(document.createElement('span'), { className: 'mw-beat-ring' })
      ring.setAttribute('aria-hidden', 'true')
      dot.append(ring)
      const going = run = play(ring, { opacity: [0.7, 0], transform: ['scale(1)', 'scale(3.2)'] }, { duration: 400, calm: 'out' })
      void going.finished.then(() => {
        run = undefined
        ring?.remove()
      })
    },
    stop: keep(el, 'heartbeat', () => {
      clearTimeout(timer)
      run?.cancel()
      ring?.remove()
      delete el.dataset.mwBeat
      if (text)
        text.textContent = own
    }),
  }
}
