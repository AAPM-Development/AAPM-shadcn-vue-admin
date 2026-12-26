/**
 * Ribbon and words by attribute, for pages a server renders (Blade, CodeIgniter, Razor):
 *
 *   <canvas data-aapm-ribbon data-tone="--chart-3" aria-hidden="true"></canvas>
 *   <button data-aapm-word="ripple magnetic">Simpan</button>
 *
 * It follows the page: a part that HTMX, Turbo or Livewire swaps in is mounted, one that leaves is cleaned up, one that
 * only moves is left alone.
 */
import type { RibbonState } from '@/components/aapm/shell/ribbon'

import { autoHide, bump, countdown, dock, dropZone, flash, GLYPHS, holdToConfirm, liveList, magnetic, morphPath, moveChild, parallax, pullToRefresh, raiseBar, reorder, revealText, ripple, rotateWords, routeProgress, scrollEdges, scrollProgress, scrollSpy, setActionState, spotlight, tilt, whenTimed, zoom } from '@/components/aapm/motion/words/core'
import { mountRibbon } from '@/components/aapm/shell/ribbon'

import { GIVE_UP_MS, leavesPage, sendsPage } from './web-messages'
import { tell } from './word-event'

type Stop = () => void
interface Mounted { stop: Stop, sync?: () => void }

const RIBBON = 'canvas[data-aapm-ribbon]'
const TARGETS = `${RIBBON}, [data-aapm-word]`
const PAUSE = 'button[data-aapm-ribbon-pause]'
const MORPH_BUTTON = 'button[data-aapm-word~="morph-button"]'

/**
 * Only words that need nothing but their element. What a word has to tell the page it sends as an event that bubbles
 * (`aapm-confirm`, `aapm-reorder`, `aapm-files`, `aapm-refresh`, `aapm-done`, `aapm-timeout`, `aapm-long-press`,
 * `aapm-pick`, `aapm-select`, `aapm-move`, `aapm-favorite`, `aapm-tags`); where a plain page has an
 * obvious next step (send the form, reload, hide the toast) the word takes it unless the event is cancelled.
 */
const WORDS: Record<string, (el: HTMLElement) => Stop> = {
  'ripple': ripple,
  'magnetic': el => magnetic(el),
  'tilt': el => tilt(el),
  'spotlight': spotlight,
  'dock': el => dock(el),
  'reveal-lines': el => revealOnce(el, 'lines'),
  'reveal-words': el => revealOnce(el, 'words'),
  'parallax': el => parallax(el),
  'scroll-progress': el => scrollProgress(el),
  'auto-hide': el => autoHide(el),
  'morph-button': pressOnce,
  'live-list': el => liveList(el),
  'flash': el => flash(el, el.dataset.tone).cancel,
  'bump': bumpOnChange,
  'zoom': el => (el instanceof HTMLImageElement ? zoom(el) : () => {}),
  'highlight': el => seenOnce(el, () => (el.dataset.mwOn = '')),
  'scroll-spy': el => scrollSpy(el),
  'scroll-edges': scrollEdges,
  'raise-bar': el => raiseBar(el),
  'rotate-words': el => rotateWords(el, (el.dataset.words ?? '').split('|').map(word => word.trim()).filter(Boolean)),
  'countdown': el => countdown(el, Number(el.dataset.seconds) || 30, () => tell(el, 'aapm-done')).stop,
  'timed': el => whenTimed(el, () => tell(el, 'aapm-timeout') && (el.hidden = true)),
  'hold': el => holdToConfirm(el, () => tell(el, 'aapm-confirm') && (el as HTMLButtonElement).form?.requestSubmit(el), { ms: Number(el.dataset.ms) || undefined }),
  'reorder': el => reorder(el, { onMove: (from, to) => {
    moveChild(el, from, to)
    tell(el, 'aapm-reorder', { from, to })
  } }),
  'drop-zone': fileZone,
  'pull-refresh': el => pullToRefresh(el, () => {
    let wait: unknown
    // A page that fetches by itself cancels the event and hands over its promise; any other page is loaded again.
    if (tell(el, 'aapm-refresh', { wait: (promise: unknown) => (wait = promise) }))
      location.reload()
    return wait
  }),
  'route-progress': pageLine,
}

function seenOnce(el: HTMLElement, show: () => void): Stop {
  const view = new IntersectionObserver((entries) => {
    if (entries.some(entry => entry.isIntersecting)) {
      view.disconnect()
      show()
    }
  }, { threshold: 0.6 })
  view.observe(el)
  return () => view.disconnect()
}

/** A badge pops when the figure the server wrote into it changes. */
function bumpOnChange(el: HTMLElement): Stop {
  let text = el.textContent
  const watch = new MutationObserver(() => {
    if (el.textContent === text)
      return
    text = el.textContent
    if (text?.trim())
      bump(el)
  })
  watch.observe(el, { childList: true, characterData: true, subtree: true })
  return () => watch.disconnect()
}

/** Dropped files go into the zone's own file input, so the form sends them like chosen ones. */
function fileZone(zone: HTMLElement): Stop {
  const input = zone.querySelector<HTMLInputElement>('input[type="file"]')
  return dropZone(zone, (files) => {
    if (input && typeof DataTransfer === 'function') {
      const carry = new DataTransfer()
      files.forEach(file => carry.items.add(file))
      input.files = carry.files
    }
    tell(zone, 'aapm-files', { files })
  })
}

/** The line runs from the click or the form that leaves for another page until that page is there. */
function pageLine(bar: HTMLElement): Stop {
  const line = routeProgress(bar)
  const gone = new AbortController()
  let givingUp: ReturnType<typeof setTimeout> | undefined
  const leave = (leaves: boolean) => {
    if (!leaves)
      return
    line.start()
    clearTimeout(givingUp)
    givingUp = setTimeout(line.stop, GIVE_UP_MS) // a file came instead of a page
  }
  const { signal } = gone
  // After the page's own handlers: one of them may have kept the click or the form.
  addEventListener('click', event => leave(leavesPage(event)), { signal })
  addEventListener('submit', event => leave(sendsPage(event)), { signal })
  addEventListener('pageshow', event => event.persisted && line.stop(), { signal })
  return () => {
    gone.abort()
    clearTimeout(givingUp)
    line.stop()
  }
}

/** The text moves when it is first seen. Without anime.js (offline, blocked) it simply stands there. */
function revealOnce(el: HTMLElement, by: 'lines' | 'words'): Stop {
  let stopped = false
  let revert: Stop = () => {}
  const view = new IntersectionObserver((entries) => {
    if (!entries.some(entry => entry.isIntersecting))
      return
    view.disconnect()
    revealText(el, { by }).then((undo) => {
      revert = undo
      if (stopped)
        undo()
    }, () => {})
  })
  view.observe(el)
  return () => {
    stopped = true
    view.disconnect()
    revert()
  }
}

/** The words of `aapm-words-more`. Their names are known here, so that nothing is fetched for a page without them. */
export const MORE_WORDS = 'blur-in empty-state shine-text annotate live-time back-to-top large-title jump-to scroll-steps carousel recording sort-rows row-expand col-resize legend-toggle tree tab-bar tab-overflow hover-pill details sheet-stack nudge resize-panels snap-corner flip-card fab-menu compare lens long-press wheel-picker drag-select kanban favorite rating tag-input placeholder-type char-limit auto-grow clearable scrub-number peek-password conditional check-mixed first-error'.split(' ')

/** The third set: a chunk in a bundler, `aapm-words-more.js` beside the classic script, fetched on first use. */
export const loadMoreWords = () => import('./words-more')

function later(el: HTMLElement, word: string): Stop {
  let stop: Stop = () => {}
  let stopped = false
  // Offline or blocked the page simply stays as it is.
  loadMoreWords().then(({ ATTRIBUTES }) => {
    if (!stopped && el.isConnected)
      stop = ATTRIBUTES[word]!(el)
  }, () => {})
  return () => {
    stopped = true
    stop()
  }
}

/** While it is busy a second press, or Enter in a field, does not send the form again. */
function pressOnce(button: HTMLElement): Stop {
  const guard = (event: Event) => {
    if (button.dataset.state === 'busy') {
      event.preventDefault()
      event.stopImmediatePropagation()
    }
  }
  button.addEventListener('click', guard, { capture: true })
  return () => button.removeEventListener('click', guard, { capture: true })
}

/** Safari stops every animation as soon as a page starts to leave: what the reader must see has to stand there at once. */
function endInSafari(button: HTMLElement) {
  if (!navigator.vendor.startsWith('Apple'))
    return
  for (const animation of button.getAnimations({ subtree: true })) {
    if (animation.effect?.getComputedTiming().endTime !== Infinity)
      animation.finish()
  }
}

/** The state lives in the attributes `data-tone`, `data-busy` and `data-paused`, so any stack can set it. */
function mountPageRibbon(canvas: HTMLCanvasElement): Mounted {
  // Kept here: an update of the page (Livewire) may take the ribbon's own attribute away.
  let state: RibbonState = 'none'
  const paused = () => canvas.hasAttribute('data-paused')
  /** Something that keeps moving needs a way to stop it (WCAG 2.2.2); without movement the button is noise. */
  const showPause = () => {
    const away = state !== 'moving' && state !== 'resting' && !paused()
    for (const button of canvas.parentElement?.querySelectorAll<HTMLElement>(PAUSE) ?? []) {
      if (button.hidden !== away)
        button.hidden = away
      button.setAttribute('aria-pressed', String(paused()))
      const icon = button.querySelector('path')
      if (icon)
        void morphPath(icon, GLYPHS[paused() ? 'play' : 'pause'])
    }
  }
  const ribbon = mountRibbon(canvas, {
    tone: canvas.dataset.tone,
    onState: (next) => {
      state = next
      showPause()
    },
  })
  const sync = () => {
    ribbon.wear(canvas.dataset.tone || null)
    ribbon.busy(canvas.hasAttribute('data-busy'))
    ribbon.pause(paused())
    showPause()
  }
  sync()
  return { stop: ribbon.stop, sync }
}

/** One runtime per page, also when a bundle and the classic script both load it. */
const RUNNING = Symbol.for('aapm.words')

/** Mounts every `data-aapm-ribbon` and `data-aapm-word`, now and as the page changes. Returns the cleanup. */
export function startAapmWords(): Stop {
  if (typeof document === 'undefined')
    return () => {}
  const page = document as Document & { [RUNNING]?: Stop }
  if (page[RUNNING])
    return page[RUNNING]

  const mounted = new Map<Element, Mounted>()
  const gone = new AbortController()
  let endWait: Stop = () => {}
  let givingUp: ReturnType<typeof setTimeout> | undefined

  /** The ribbons a form or button stands in front of: their parent holds both. */
  const ribbonsBehind = (el: Element) => [...mounted.keys()].filter(canvas => canvas.matches(RIBBON) && canvas.parentElement?.contains(el))

  function mount(el: HTMLElement) {
    if (mounted.has(el) || !el.isConnected || !el.matches(TARGETS))
      return
    if (el instanceof HTMLCanvasElement && el.matches(RIBBON)) {
      mounted.set(el, mountPageRibbon(el))
      return
    }
    const stops = (el.dataset.aapmWord ?? '').split(/\s+/).flatMap(word => WORDS[word]?.(el) ?? (MORE_WORDS.includes(word) ? later(el, word) : []))
    mounted.set(el, { stop: () => stops.forEach(stop => stop()) })
  }
  function unmount(el: Element) {
    mounted.get(el)?.stop()
    mounted.delete(el)
  }
  function scan(root: HTMLElement) {
    mount(root)
    root.querySelectorAll<HTMLElement>(TARGETS).forEach(mount)
  }

  const observer = new MutationObserver((changes) => {
    for (const el of mounted.keys()) {
      if (!el.isConnected)
        unmount(el)
    }
    for (const { attributeName, target, addedNodes } of changes) {
      if (attributeName === 'hidden') {
        if (target instanceof Element && target.matches(PAUSE))
          ribbonsBehind(target).forEach(canvas => mounted.get(canvas)?.sync?.())
      }
      else if (attributeName?.startsWith('data-aapm-')) {
        unmount(target as Element)
        mount(target as HTMLElement)
      }
      else if (attributeName) {
        mounted.get(target as Element)?.sync?.()
      }
      for (const node of addedNodes) {
        if (node instanceof HTMLElement)
          scan(node)
      }
    }
  })

  function wait(form: HTMLFormElement, submitter: HTMLElement | null) {
    endWait()
    const ribbons = ribbonsBehind(form)
    const button = submitter?.matches(MORPH_BUTTON) ? submitter : null
    const show = (on: boolean) => {
      ribbons.forEach(canvas => canvas.toggleAttribute('data-busy', on))
      if (button) {
        void setActionState(button, on ? 'busy' : 'idle')
        endInSafari(button)
      }
    }
    endWait = () => {
      clearTimeout(givingUp)
      show(false)
      endWait = () => {}
    }
    givingUp = setTimeout(endWait, GIVE_UP_MS)
    show(true)
  }

  function boot() {
    scan(document.documentElement)
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributeFilter: ['data-aapm-word', 'data-aapm-ribbon', 'data-tone', 'data-busy', 'data-paused', 'hidden'],
    })
  }

  const { signal } = gone
  document.addEventListener('submit', event => sendsPage(event) && wait(event.target as HTMLFormElement, event.submitter), { signal })
  document.addEventListener('click', (event) => {
    const button = event.target instanceof Element && event.target.closest(PAUSE)
    if (button)
      ribbonsBehind(button).forEach(canvas => canvas.toggleAttribute('data-paused'))
  }, { signal })
  addEventListener('pageshow', event => event.persisted && endWait(), { signal }) // back from the next page
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', boot, { once: true, signal })
  else
    boot()

  return page[RUNNING] = () => {
    delete page[RUNNING]
    gone.abort()
    observer.disconnect()
    endWait()
    for (const el of mounted.keys())
      unmount(el)
  }
}
