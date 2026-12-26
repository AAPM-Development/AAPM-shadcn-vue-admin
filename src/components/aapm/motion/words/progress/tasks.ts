import { WAIT_MARK } from '../../../kit/wait-mark'
import { spoken } from '../aria'
import { play } from '../play'
import { after, glide, topsOf, whileSeen } from './shared'

type Stop = () => void
type TaskState = 'running' | 'done' | 'failed'

export interface TaskListOptions {
  /** Said after the name of a step: "Menyimpan: sedang berjalan". */
  running?: string
  done?: string
  failed?: string
}

/** The mark of a step: a ring while it waits, the AAPM waiting mark while it runs, a check or a cross at its end. */
const MARK = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
  + '<circle data-mw-glyph="ring" cx="10" cy="10" r="6.5"/>'
  + '<path data-mw-glyph="check" pathLength="1" d="M4.5 10.5l3.5 3.5 7.5-8"/>'
  + '<path data-mw-glyph="cross" pathLength="1" d="M5.5 5.5l9 9M14.5 5.5l-9 9"/>'
  + '</svg>'
  + `<svg data-mw-glyph="wait" data-slot="wait-ring" data-kind="pure" viewBox="-3 -3 44 46.5" fill="none" fill-rule="evenodd">${Object.entries(WAIT_MARK).map(([part, d]) => `<path data-part="${part}" d="${d}"/>`).join('')}</svg>`

/**
 * The steps of one long job (`.mw-tasks`, an `<ol>` of steps): a step that waits is muted, the one that runs has the
 * waiting mark, full ink and `aria-current="step"`, a finished one draws its check, a failed one shows a cross and
 * says why underneath, and what follows glides down for it. Each change is said once, politely. The marks are made
 * here; a step that brings its own `[data-mw-mark]` keeps it. The steps are looked up by position at every call.
 */
export function taskList(list: HTMLElement, options: TaskListOptions = {}): { start: (index: number) => void, done: (index: number) => void, fail: (index: number, message?: string) => void, stop: Stop } {
  const words = { running: options.running ?? 'sedang berjalan', done: options.done ?? 'selesai', failed: options.failed ?? 'gagal' }
  const found = new Map<HTMLElement, { state: string | null, current: string | null }>()
  const added = new Set<Element>()
  const live = spoken('', true)
  let news: string[] = []
  let unwatch: Stop | undefined
  list.after(live)

  function say(text: string) {
    // A step that ends and the next that starts in the same turn are one piece of news.
    if (!news.length) {
      queueMicrotask(() => {
        if (!news.length)
          return
        if (!live.isConnected)
          list.after(live)
        live.textContent = news.join('. ')
        news = []
      })
    }
    news.push(text)
  }
  function prepare(step: HTMLElement) {
    if (!found.has(step))
      found.set(step, { state: step.getAttribute('data-state'), current: step.getAttribute('aria-current') })
    if (step.querySelector('[data-mw-mark]'))
      return
    const mark = document.createElement('span')
    mark.dataset.mwMark = ''
    mark.setAttribute('aria-hidden', 'true')
    mark.innerHTML = MARK
    step.prepend(mark)
    added.add(mark)
  }
  const nameOf = (step: HTMLElement) => [...step.childNodes]
    .filter(node => !(node instanceof Element && node.matches('[data-mw-mark], [data-mw-task-error]')))
    .map(node => node.textContent)
    .join('')
    .replace(/\s+/g, ' ')
    .trim()

  function to(index: number, state: TaskState, message?: string) {
    const step = list.children[index]
    if (!(step instanceof HTMLElement))
      return
    prepare(step)
    const was = step.dataset.state
    const reason = step.querySelector('[data-mw-task-error]')
    if (was === state && (reason?.textContent ?? '') === (state === 'failed' ? message ?? '' : ''))
      return
    // What stands under this step moves when a reason appears or leaves: other steps, and what follows the list.
    const below = [...after(step), ...after(list)].filter(el => el !== live)
    const before = topsOf(below)
    reason?.remove()
    step.dataset.state = state
    for (const other of list.children) {
      if (other !== step && other.getAttribute('aria-current') === 'step' && other instanceof HTMLElement) {
        prepare(other)
        other.removeAttribute('aria-current')
      }
    }
    if (state === 'running')
      step.setAttribute('aria-current', 'step')
    else
      step.removeAttribute('aria-current')
    if (state === 'failed' && message) {
      const why = document.createElement('span')
      why.dataset.mwTaskError = ''
      why.textContent = message
      step.append(why)
      added.add(why)
      play(why, { opacity: [0, 1], transform: ['translateY(-4px)', 'none'] }, { calm: 'in' })
    }
    glide(below, before)
    const stroke = state !== 'running' && was !== state && step.querySelector(`[data-mw-glyph="${state === 'done' ? 'check' : 'cross'}"]`)
    if (stroke)
      play(stroke, { strokeDashoffset: [1, 0] }, { duration: 320, ease: 'emphasis', calm: 'in' })
    say(`${nameOf(step)}: ${words[state]}${state === 'failed' && message ? `. ${message}` : ''}`)
    // The waiting mark is the only thing that loops, and only while a step runs where someone can see it.
    const busy = [...list.children].some(el => el.getAttribute('data-state') === 'running')
    if (busy)
      unwatch ??= whileSeen(list)
    else
      unwatch = void unwatch?.()
  }

  for (const step of list.children) {
    if (step instanceof HTMLElement)
      prepare(step)
  }
  return {
    start: index => to(index, 'running'),
    done: index => to(index, 'done'),
    fail: (index, message) => to(index, 'failed', message),
    stop() {
      unwatch = void unwatch?.()
      news = []
      live.remove()
      added.forEach(node => node.remove())
      for (const [step, was] of found) {
        for (const [name, value] of [['data-state', was.state], ['aria-current', was.current]] as const) {
          if (value === null)
            step.removeAttribute(name)
          else
            step.setAttribute(name, value)
        }
      }
      found.clear()
    },
  }
}
