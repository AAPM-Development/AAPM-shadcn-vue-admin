import type { RibbonState } from '@/components/aapm/shell/ribbon'

/**
 * Ribbon and words by attribute, for pages a server renders (Blade, CodeIgniter, Razor):
 *
 *   <canvas data-aapm-ribbon data-tone="--chart-3" aria-hidden="true"></canvas>
 *   <button data-aapm-word="ripple magnetic">Simpan</button>
 *
 * It follows the page: a part that HTMX, Turbo or Livewire swaps in is mounted, one that leaves is cleaned up, one that
 * only moves is left alone.
 */
import { autoHide, dock, GLYPHS, magnetic, morphPath, parallax, revealText, ripple, scrollProgress, setActionState, spotlight, tilt } from '@/components/aapm/motion/words/core'
import { mountRibbon } from '@/components/aapm/shell/ribbon'

import { GIVE_UP_MS, sendsPage } from './web-messages'

type Stop = () => void
interface Mounted { stop: Stop, sync?: () => void }

const RIBBON = 'canvas[data-aapm-ribbon]'
const TARGETS = `${RIBBON}, [data-aapm-word]`
const PAUSE = 'button[data-aapm-ribbon-pause]'
const MORPH_BUTTON = 'button[data-aapm-word~="morph-button"]'

/** Only words that need nothing but their element. One that takes a value or answers an event is called from code. */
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
    const stops = (el.dataset.aapmWord ?? '').split(/\s+/).flatMap(word => WORDS[word]?.(el) ?? [])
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
