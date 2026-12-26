import { spoken } from '../aria'
import { DURATION, isCalm, play } from '../play'
import { onView } from '../seen'
import { marker } from '../wayfinding/shared'

type Stop = () => void

export interface PlaceholderOptions {
  /** Ms per typed letter, and how long an example stands. */
  letter?: number
  hold?: number
  /** How often the examples go round before the field rests with its own placeholder. */
  rounds?: number
}
/**
 * An empty field shows what can be typed into it: its placeholder types an example, holds it, erases it, and takes the
 * next. It stops for good the moment the field gets the focus or a value, and after `rounds` turns. It pauses off
 * screen and in a hidden tab. Calm: whole examples, one every four seconds.
 */
export function typePlaceholder(input: HTMLInputElement | HTMLTextAreaElement, examples: string[], options: PlaceholderOptions = {}): Stop {
  const { letter = 55, hold = 1600, rounds = 2 } = options
  const own = input.getAttribute('placeholder')
  let timer: ReturnType<typeof setTimeout> | undefined
  let word = 0
  let length = 0
  let erasing = false
  let over = false
  const rest = () => own === null ? input.removeAttribute('placeholder') : input.setAttribute('placeholder', own)
  function step() {
    const text = examples[word % examples.length]!
    if (word >= examples.length * rounds) {
      stop()
      return
    }
    if (isCalm()) {
      input.placeholder = text
      word++
      timer = setTimeout(step, 4000)
      return
    }
    length += erasing ? -1 : 1
    input.placeholder = text.slice(0, length)
    let wait = erasing ? letter / 2 : letter
    if (!erasing && length === text.length) {
      erasing = true
      wait = hold
    }
    else if (erasing && length === 0) {
      erasing = false
      word++
      wait = 320
    }
    timer = setTimeout(step, wait)
  }
  const watch = onView(input, (visible) => {
    clearTimeout(timer)
    if (visible && !over && examples.length)
      timer = setTimeout(step, 400)
  })
  const touched = () => stop()
  input.addEventListener('focus', touched)
  input.addEventListener('input', touched)
  if (input.value || document.activeElement === input)
    stop()
  function stop() {
    if (over)
      return
    over = true
    clearTimeout(timer)
    // The observer may still be being made when a filled field stops the word at once.
    queueMicrotask(() => watch())
    input.removeEventListener('focus', touched)
    input.removeEventListener('input', touched)
    rest()
  }
  return stop
}

const MINUTE = 60_000
const HOUR = 60 * MINUTE
export interface LiveTimeOptions {
  locale?: string
  /** What the first minute says. */
  now?: string
}
/**
 * "2 menit lalu" that stays true. A `<time datetime>` reads as an age for a day, then "kemarin", then its date. There
 * is one timer, set for the moment the words change, never a ticking interval; a tab that comes back is brought up to
 * date. `title` holds the full date and time.
 */
export function liveTime(el: HTMLTimeElement, options: LiveTimeOptions = {}): Stop {
  const { locale = 'id-ID', now: fresh = 'baru saja' } = options
  const marks = marker()
  const own = el.textContent
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  let timer: ReturnType<typeof setTimeout> | undefined
  const midnight = (at: Date, days = 0) => new Date(at.getFullYear(), at.getMonth(), at.getDate() + days).getTime()

  function read(at: Date, now: Date): { text: string, next?: number } {
    const age = now.getTime() - at.getTime()
    const date = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(at)
    const ago = (n: number, unit: 'minute' | 'hour') => relative.format(-n, unit).replace(' yang lalu', ' lalu')
    if (age < 0)
      return { text: date, next: -age }
    if (age < MINUTE)
      return { text: fresh, next: MINUTE - age }
    if (age < HOUR)
      return { text: ago(Math.floor(age / MINUTE), 'minute'), next: MINUTE - age % MINUTE }
    if (age < 24 * HOUR)
      return { text: ago(Math.floor(age / HOUR), 'hour'), next: HOUR - age % HOUR }
    if (midnight(at, 1) === midnight(now))
      return { text: relative.format(-1, 'day'), next: midnight(now, 1) - now.getTime() }
    return { text: date }
  }
  function tell(first = false) {
    clearTimeout(timer)
    const at = new Date(el.dateTime)
    if (Number.isNaN(at.getTime()))
      return
    const { text, next } = read(at, new Date())
    if (el.textContent !== text) {
      el.textContent = text
      if (!first)
        play(el, { opacity: [0, 1] }, { duration: DURATION.base, calm: 'in' })
    }
    marks.set(el, 'title', new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeStyle: 'short' }).format(at))
    // A timeout holds 24 days at most; a later change is looked at again by then.
    if (next !== undefined)
      timer = setTimeout(tell, Math.min(next + 20, 2 ** 31 - 1))
  }
  const back = () => document.visibilityState === 'visible' && tell()
  const changes = new MutationObserver(() => tell())
  changes.observe(el, { attributes: true, attributeFilter: ['datetime'] })
  document.addEventListener('visibilitychange', back)
  tell(true)
  return () => {
    clearTimeout(timer)
    changes.disconnect()
    document.removeEventListener('visibilitychange', back)
    marks.restore()
    el.textContent = own
  }
}

export interface SecretOptions {
  /** It covers itself again after this many ms. */
  hideAfter?: number
  /** Name of the button. The state is told by `aria-pressed`. */
  label?: string
}
/**
 * A value that stays covered until it is asked for. `el` holds `[data-mw-secret]` with the covered text
 * (`•••• 4821`) and a `<button>`. The real value is fetched on the press, is in the page only while it is shown, and is
 * covered again after ten seconds, when the window loses the focus, and when the tab is hidden.
 */
export function secret(el: HTMLElement, getValue: () => string | Promise<string>, options: SecretOptions = {}): Stop {
  const { hideAfter = 10_000, label = 'Tampilkan nilai' } = options
  const value = el.querySelector<HTMLElement>('[data-mw-secret]')
  const button = el.querySelector<HTMLButtonElement>('button')
  if (!value || !button)
    return () => {}
  const marks = marker()
  const covered = value.textContent
  let timer: ReturnType<typeof setTimeout> | undefined
  let asked = 0
  let shown = false
  marks.set(button, 'aria-pressed', 'false')
  if (!button.textContent?.trim())
    marks.set(button, 'aria-label', label)
  function cover() {
    asked++
    clearTimeout(timer)
    marks.set(button!, 'aria-busy', null)
    if (!shown)
      return
    shown = false
    value!.textContent = covered
    value!.removeAttribute('data-mw-shown')
    marks.set(button!, 'aria-pressed', 'false')
    play(value!, { opacity: [0, 1] }, { duration: DURATION.exit, calm: 'in' })
  }
  async function press() {
    if (shown) {
      cover()
      return
    }
    const mine = ++asked
    marks.set(button!, 'aria-busy', 'true')
    try {
      const text = await getValue()
      if (mine !== asked)
        return
      shown = true
      value!.textContent = text
      value!.setAttribute('data-mw-shown', '')
      marks.set(button!, 'aria-pressed', 'true')
      play(value!, { opacity: [0.4, 1], filter: ['blur(6px)', 'blur(0px)'] }, { duration: DURATION.base, calm: 'in' })
      timer = setTimeout(cover, hideAfter)
    }
    finally {
      if (mine === asked)
        marks.set(button!, 'aria-busy', null)
    }
  }
  const away = () => document.visibilityState === 'hidden' && cover()
  const click = () => void press()
  button.addEventListener('click', click)
  window.addEventListener('blur', cover)
  document.addEventListener('visibilitychange', away)
  return () => {
    button.removeEventListener('click', click)
    window.removeEventListener('blur', cover)
    document.removeEventListener('visibilitychange', away)
    asked++
    clearTimeout(timer)
    value.textContent = covered
    value.removeAttribute('data-mw-shown')
    marks.restore()
  }
}

export interface FitNumberOptions {
  locale?: string
  /** Written before the figure: `Rp `. */
  prefix?: string
  suffix?: string
}
/**
 * A figure that is never cut off. It is written in full while that fits its box, and in the short form ("Rp 1,25 jt")
 * when it does not. A screen reader always gets the full figure, and so does `title`.
 */
export function fitNumber(el: HTMLElement, value: number, options: FitNumberOptions = {}): Stop {
  const { locale = 'id-ID', prefix = '', suffix = '' } = options
  const own = [...el.childNodes]
  const marks = marker()
  const full = prefix + new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value) + suffix
  const short = prefix + new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 2 }).format(value) + suffix
  const ruler = document.createElement('span')
  ruler.setAttribute('aria-hidden', 'true')
  ruler.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;pointer-events:none;inset-inline-start:0;top:0;max-width:none'
  ruler.textContent = full
  const seen = document.createElement('span')
  seen.setAttribute('aria-hidden', 'true')
  seen.style.whiteSpace = 'nowrap'
  const holder = document.createElement('span')
  holder.style.cssText = 'display:block;position:relative;overflow:clip'
  holder.append(spoken(full), seen, ruler)
  el.replaceChildren(holder)
  marks.set(el, 'title', full)
  let fits: boolean | undefined
  function measure() {
    const now = ruler.getBoundingClientRect().width <= holder.clientWidth + 0.5
    if (now === fits)
      return
    const first = fits === undefined
    fits = now
    seen.textContent = now ? full : short
    if (!first)
      play(seen, { opacity: [0, 1] }, { duration: DURATION.base, calm: 'in' })
  }
  measure()
  const sizes = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : undefined
  sizes?.observe(holder)
  return () => {
    sizes?.disconnect()
    el.replaceChildren(...own)
    marks.restore()
  }
}
