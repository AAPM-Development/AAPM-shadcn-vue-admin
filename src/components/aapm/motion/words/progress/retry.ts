import { spoken } from '../aria'
import { DURATION, play } from '../play'

type Stop = () => void

export interface RetryOptions {
  /** Seconds before each automatic try. After the last one only the button is left. */
  delays?: number[]
  /** `false`: no automatic tries, only the button. */
  auto?: boolean
  /** Where the focus goes when the panel leaves with the focus inside. Default: the nearest control after it. */
  returnTo?: HTMLElement
  onSuccess?: () => void
  text?: Partial<RetryText>
}
interface RetryText {
  trying: string
  waiting: (seconds: number) => string
  failed: string
  gaveUp: string
  cancelled: string
  success: string
}
const TEXT: RetryText = {
  trying: 'Mencoba lagi',
  waiting: seconds => `Mencoba lagi dalam ${seconds} detik`,
  failed: 'Belum berhasil',
  gaveUp: 'Belum berhasil. Coba lagi nanti.',
  cancelled: 'Percobaan otomatis dihentikan',
  success: 'Berhasil',
}
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * An error panel that tries again. The panel holds a `[data-mw-retry]` button and may hold `[data-mw-cancel]`,
 * `[data-mw-retry-icon]` and `[data-mw-countdown]` (made when missing). The next automatic try waits 2, then 5, then
 * 15 seconds with the seconds counting down in sight; the button tries at once, cancel ends the automatic tries.
 * The countdown rests while the tab is hidden, there is never a second try while one is under way, every turn is
 * said to a screen reader, and when `attempt` resolves the panel fades out and is hidden. `data-state` on the panel
 * is `waiting`, `trying`, `failed` or `idle` for the page's own styling.
 */
export function retry(panel: HTMLElement, attempt: () => Promise<unknown>, options: RetryOptions = {}): { stop: Stop, now: () => void } {
  const { delays = [2, 5, 15], returnTo, onSuccess } = options
  const text = { ...TEXT, ...options.text }
  const part = <T extends HTMLElement>(selector: string) => panel.querySelector<T>(selector)
  const found = {
    state: panel.getAttribute('data-state'),
    hidden: panel.hidden,
    busy: panel.getAttribute('aria-busy'),
    note: part('[data-mw-countdown]')?.textContent,
    cancel: part('[data-mw-cancel]')?.hidden,
  }
  const made = new Set<Element>()
  const live = spoken('', true)
  let auto = options.auto ?? true
  let failures = 0
  let busy = false
  let stopped = false
  let counting = false
  let deadline = 0
  let left = 0
  let timer: ReturnType<typeof setTimeout> | undefined

  const button = () => part<HTMLElement>('[data-mw-retry]') ?? part<HTMLElement>('button')
  function note(words: string) {
    let slot = part('[data-mw-countdown]')
    if (!slot) {
      slot = document.createElement('p')
      slot.dataset.mwCountdown = ''
      panel.append(slot)
      made.add(slot)
    }
    slot.textContent = words
  }
  function say(words: string) {
    if (!live.isConnected)
      panel.append(live)
    live.textContent = words
  }
  function state(name: 'waiting' | 'trying' | 'failed' | 'idle') {
    panel.dataset.state = name
    const cancel = part('[data-mw-cancel]')
    if (!cancel)
      return
    // A button that hides under the focus would drop it on the page.
    if (name !== 'waiting' && cancel.contains(document.activeElement))
      button()?.focus()
    cancel.hidden = name !== 'waiting'
  }

  /** Reads the clock, so a timer that fires late cannot make the figure lie. */
  function tick() {
    clearTimeout(timer)
    const ms = deadline - performance.now()
    if (ms <= 0) {
      counting = false
      void go()
      return
    }
    note(text.waiting(Math.ceil(ms / 1000 - 1e-6)))
    timer = setTimeout(tick, (ms % 1000 || 1000) + 4)
  }
  function wait(seconds: number) {
    counting = true
    left = seconds * 1000
    state('waiting')
    note(text.waiting(seconds))
    if (!document.hidden)
      resume()
  }
  function resume() {
    deadline = performance.now() + left
    tick()
  }
  function rest() {
    if (!counting)
      return
    if (document.hidden) {
      clearTimeout(timer)
      left = Math.max(0, deadline - performance.now())
    }
    else {
      resume()
    }
  }

  async function go() {
    if (busy || stopped)
      return
    busy = true
    counting = false
    clearTimeout(timer)
    state('trying')
    panel.setAttribute('aria-busy', 'true')
    button()?.setAttribute('aria-disabled', 'true')
    note(text.trying)
    say(text.trying)
    const icon = part('[data-mw-retry-icon]')
    if (icon)
      play(icon, { transform: ['rotate(0deg)', 'rotate(360deg)'] }, { duration: 400, ease: 'emphasis' })
    const ok = await Promise.resolve().then(attempt).then(() => true, () => false)
    busy = false
    if (stopped)
      return
    panel.removeAttribute('aria-busy')
    button()?.removeAttribute('aria-disabled')
    if (!ok) {
      failures++
      const next = auto ? delays[failures] : undefined
      if (next === undefined) {
        state('failed')
        note(auto ? text.gaveUp : text.failed)
        say(auto ? text.gaveUp : text.failed)
      }
      else {
        say(`${text.failed}. ${text.waiting(next)}`)
        wait(next)
      }
      return
    }
    say(text.success)
    note('')
    const fade = play(panel, { opacity: [1, 0] }, { duration: DURATION.exit, ease: 'exit', calm: 'out', fill: 'forwards' })
    await fade.finished
    if (stopped)
      return
    if (panel.contains(document.activeElement)) {
      const others = [...document.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(el => !panel.contains(el) && el.getClientRects().length)
      const target = returnTo ?? others.find(el => panel.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) ?? others.at(-1)
      target?.focus()
    }
    panel.hidden = true
    fade.cancel()
    // Outside the panel now, so the news outlives it.
    panel.after(live)
    onSuccess?.()
  }

  function press(event: Event) {
    const target = event.target instanceof Element ? event.target.closest('[data-mw-retry], [data-mw-cancel], button') : null
    if (!target || !panel.contains(target))
      return
    if (target.matches('[data-mw-cancel]')) {
      if (!counting)
        return
      counting = false
      auto = false
      clearTimeout(timer)
      state('idle')
      note(text.cancelled)
      say(text.cancelled)
    }
    else if (target === button()) {
      void go()
    }
  }
  panel.addEventListener('click', press)
  document.addEventListener('visibilitychange', rest)
  panel.append(live)
  if (auto && delays[0] !== undefined)
    wait(delays[0])
  else
    state('idle')

  return {
    now: () => void go(),
    stop() {
      stopped = true
      clearTimeout(timer)
      panel.removeEventListener('click', press)
      document.removeEventListener('visibilitychange', rest)
      live.remove()
      made.forEach(node => node.remove())
      const slot = part('[data-mw-countdown]')
      if (slot && found.note !== undefined)
        slot.textContent = found.note
      const cancel = part('[data-mw-cancel]')
      if (cancel && found.cancel !== undefined)
        cancel.hidden = found.cancel
      button()?.removeAttribute('aria-disabled')
      panel.hidden = found.hidden
      for (const [name, value] of [['data-state', found.state], ['aria-busy', found.busy]] as const) {
        if (value === null)
          panel.removeAttribute(name)
        else
          panel.setAttribute(name, value)
      }
    },
  }
}
