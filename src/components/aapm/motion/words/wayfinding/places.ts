/**
 * Words that take the reader to a place, or back to one: a link that jumps to a section of the same page, a list that
 * loads its next page when its end comes near, and a list that returns to the row that was opened.
 */
import type { Stop } from './shared'

import { spoken } from '../aria'
import { flash } from '../live'
import { reach, scrollerOf, scrollTo, viewOf } from './shared'

export interface JumpToOptions {
  /** Room to leave above the target, in px: the height of a sticky bar. A function is asked at each jump. */
  offset?: number | (() => number)
  /** A sticky bar to measure instead: the target lands just under it. */
  bar?: Element
  /** Write the hash to the address, so Back returns to where the reader was. Default: true. */
  history?: boolean
  /** Tone of the flash on the target, a token name. `false` for none. */
  tone?: string | false
}

/**
 * Links inside a page (`a[href^="#"]`) that bring their target into view under any sticky bar, hand it the keyboard
 * focus, and flash it once so the eye finds it. The hash goes into the history, and Back returns to the place the
 * reader jumped from. A link whose target does not exist, and a click with a modifier key, are left to the browser.
 */
export function jumpTo(root: ParentNode = document, options: JumpToOptions = {}): Stop {
  const { history: write = true, tone = '--primary' } = options
  /** Where the reader stood before each jump, by the address of that moment. */
  const places = new Map<string, { scroller: HTMLElement, top: number }>()
  let unreach: Stop = () => {}
  const targetOf = (hash: string) => {
    try {
      return hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null
    }
    catch {
      return null
    }
  }
  function bring(target: HTMLElement) {
    const scroller = scrollerOf(target)
    const view = viewOf(scroller)
    const room = options.bar
      ? Math.max(0, options.bar.getBoundingClientRect().bottom - view.top)
      : typeof options.offset === 'function' ? options.offset() : options.offset ?? 0
    scrollTo(scroller, scroller.scrollTop + target.getBoundingClientRect().top - view.top - room)
    unreach()
    unreach = reach(target)
    if (tone)
      flash(target, tone)
    return scroller
  }
  const click = (e: Event) => {
    const event = e as MouseEvent
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return
    const link = (event.target as Element).closest?.<HTMLAnchorElement>('a[href^="#"]')
    const hash = link?.getAttribute('href') ?? ''
    const target = link && !link.target ? targetOf(hash) : null
    if (!target)
      return
    event.preventDefault()
    const scroller = scrollerOf(target)
    const from = { scroller, top: scroller.scrollTop }
    bring(target)
    if (write && location.hash !== hash) {
      places.set(location.href, from)
      history.pushState(history.state, '', hash)
    }
  }
  const back = () => {
    const place = places.get(location.href)
    const target = targetOf(location.hash)
    if (place?.scroller.isConnected)
      scrollTo(place.scroller, place.top)
    else if (target && places.size)
      bring(target)
  }
  root.addEventListener('click', click)
  window.addEventListener('popstate', back)
  return () => {
    root.removeEventListener('click', click)
    window.removeEventListener('popstate', back)
    unreach()
    places.clear()
  }
}

export interface LoadMoreOptions {
  /** How near the end must come before the next page is asked for. */
  rootMargin?: string
  /** The box that scrolls, when it is not the page. */
  root?: HTMLElement
  /** Said to a screen reader after each page, for example `() => '20 baris lagi dimuat'`. */
  say?: string | (() => string)
  /** The words of the button and the states. */
  labels?: Partial<Record<'more' | 'loading' | 'end' | 'failed', string>>
}

/**
 * A list without page numbers. `sentinel` is an element after the last row: when it comes within 400 px of the view,
 * `load()` is called for the next page. Never twice at once. The sentinel holds a real button, so the next page can
 * also be asked for without scrolling; while loading it shows the waiting mark (its own `[data-mw-load-busy]` child,
 * or one the word adds). `'end'` leaves the words "Semua sudah dimuat" and the word stops. A rejection turns the
 * button into "Gagal memuat. Coba lagi" and waits for the press. State: `data-mw-state` on the sentinel.
 */
export function loadMore(sentinel: HTMLElement, load: () => Promise<'more' | 'end'>, options: LoadMoreOptions = {}): Stop {
  const { rootMargin = '400px', say = 'Baris berikutnya dimuat' } = options
  const text = { more: 'Muat lagi', loading: 'Memuat', end: 'Semua sudah dimuat', failed: 'Gagal memuat. Coba lagi', ...options.labels }
  const own = !sentinel.querySelector('[data-mw-load-busy]')
  const mark = sentinel.querySelector<HTMLElement>('[data-mw-load-busy]') ?? document.createElement('span')
  if (own) {
    mark.className = 'aapm-web-ring'
    mark.dataset.mwLoadBusy = ''
    mark.setAttribute('aria-hidden', 'true')
  }
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'mw-load-more-button'
  const note = document.createElement('p')
  note.className = 'mw-load-more-note'
  const status = spoken('', true)
  const hadState = sentinel.getAttribute('data-mw-state')
  let state: 'idle' | 'loading' | 'end' | 'failed' = 'idle'
  let alive = true
  let watch: IntersectionObserver | undefined
  let unreach: Stop = () => {}
  function show(next: typeof state) {
    state = next
    sentinel.dataset.mwState = next
    button.textContent = next === 'failed' ? text.failed : next === 'loading' ? text.loading : text.more
    // A button that is working keeps the focus it has; it only stops answering.
    if (next === 'loading')
      button.setAttribute('aria-disabled', 'true')
    else
      button.removeAttribute('aria-disabled')
    note.textContent = next === 'end' ? text.end : ''
    if (next === 'end') {
      const held = button === document.activeElement
      button.remove()
      if (held)
        unreach = reach(note)
    }
    else if (!button.isConnected || !status.isConnected || (own && !mark.isConnected)) {
      // Put back what a re-render took away.
      sentinel.append(...(own ? [mark] : []), button, note, status)
    }
  }
  async function next() {
    if (state === 'loading' || state === 'end' || !alive)
      return
    show('loading')
    status.textContent = ''
    let result: 'more' | 'end' | 'failed'
    try {
      result = await load()
    }
    catch {
      result = 'failed'
    }
    if (!alive)
      return
    show(result === 'more' ? 'idle' : result)
    status.textContent = result === 'failed' ? text.failed : result === 'end' ? text.end : typeof say === 'function' ? say() : say
    if (result === 'end') {
      watch?.disconnect()
    }
    else if (result === 'more') {
      // A short page leaves the end in view and nothing would change for the observer: ask it again.
      watch?.unobserve(sentinel)
      watch?.observe(sentinel)
    }
  }
  const press = () => void next()
  if (typeof IntersectionObserver === 'function') {
    watch = new IntersectionObserver((entries) => {
      // After a failure only the reader starts again: a list must not hammer a server that is down.
      if (state === 'idle' && entries.some(entry => entry.isIntersecting))
        void next()
    }, { root: options.root ?? null, rootMargin })
  }
  button.addEventListener('click', press)
  sentinel.append(...(own ? [mark] : []), button, note, status)
  show('idle')
  watch?.observe(sentinel)
  return () => {
    alive = false
    watch?.disconnect()
    button.removeEventListener('click', press)
    unreach()
    button.remove()
    note.remove()
    status.remove()
    if (own)
      mark.remove()
    if (hadState === null)
      sentinel.removeAttribute('data-mw-state')
    else
      sentinel.setAttribute('data-mw-state', hadState)
  }
}

export interface ReturnPlaceOptions {
  /** The box that scrolls. Default: the nearest one around the list, or the page. */
  scroller?: HTMLElement
  /** How long to wait for the row to exist again, in ms. */
  wait?: number
  /** Minutes after which a remembered place is too old to return to. */
  maxAge?: number
  /** Tone of the flash on the row, a token name. `false` for none. */
  tone?: string | false
  /** Return `true` when this showing of the list is a new visit, not a return. Default: a page loaded by a link or by reload after the place was saved. */
  fresh?: () => boolean
}

interface Place { id: string, top: number, at: number }

/**
 * A list that takes the reader back to where they were. When a row (`[data-mw-id]`) is opened, its id and the scroll
 * position are kept in `sessionStorage` under `key`. The next time the list is shown the position is restored as soon
 * as that row exists (it may still be loading; the word gives up after two seconds), the row is flashed, and it takes
 * the keyboard focus if nothing else has it. A place is used once, and a new visit forgets it.
 */
export function returnPlace(list: HTMLElement, key: string, options: ReturnPlaceOptions = {}): Stop {
  const { wait = 2000, maxAge = 30, tone = '--primary' } = options
  const name = `mw-return:${key}`
  const scroller = options.scroller ?? scrollerOf(list)
  const store = () => {
    try {
      return window.sessionStorage
    }
    catch {
      return undefined
    }
  }
  const rowOf = (id: string) => [...list.querySelectorAll<HTMLElement>('[data-mw-id]')].find(row => row.dataset.mwId === id)
  let changes: MutationObserver | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let unreach: Stop = () => {}
  const quiet = () => {
    changes?.disconnect()
    changes = undefined
    clearTimeout(timer)
  }
  function restore(place: Place) {
    const row = rowOf(place.id)
    if (!row)
      return false
    quiet()
    scroller.scrollTop = place.top
    // The list may have changed since: the row counts, not the number.
    const view = viewOf(scroller)
    const box = row.getBoundingClientRect()
    if (box.bottom < view.top || box.top > view.top + view.height)
      scroller.scrollTop += box.top + box.height / 2 - (view.top + view.height / 2)
    if (tone)
      flash(row, tone)
    if (!document.activeElement || document.activeElement === document.body)
      unreach = reach(row.matches('a[href], button, [tabindex]') ? row : row.querySelector<HTMLElement>('a[href], button, [tabindex]') ?? row)
    return true
  }
  let place: Place | undefined
  try {
    place = JSON.parse(store()?.getItem(name) ?? 'null') ?? undefined
    store()?.removeItem(name)
  }
  catch {}
  const loaded = typeof performance !== 'undefined' ? performance.timeOrigin : 0
  const kind = typeof performance !== 'undefined' && typeof performance.getEntriesByType === 'function' ? (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type : undefined
  const fresh = options.fresh ?? (() => !!place && place.at < loaded && (kind === 'navigate' || kind === 'reload'))
  if (place && typeof place.id === 'string' && Date.now() - place.at < maxAge * 60_000 && !fresh() && !restore(place)) {
    const found = place
    changes = typeof MutationObserver === 'function' ? new MutationObserver(() => restore(found)) : undefined
    changes?.observe(list, { childList: true, subtree: true })
    timer = setTimeout(quiet, wait)
  }
  const open = (e: Event) => {
    const row = (e.target as Element).closest?.<HTMLElement>('[data-mw-id]')
    if (!row || !list.contains(row))
      return
    try {
      store()?.setItem(name, JSON.stringify({ id: row.dataset.mwId!, top: scroller.scrollTop, at: Date.now() } satisfies Place))
    }
    catch {}
  }
  // In the capture phase: the click that opens a row often takes the list away before it bubbles.
  list.addEventListener('click', open, true)
  return () => {
    quiet()
    unreach()
    list.removeEventListener('click', open, true)
  }
}
