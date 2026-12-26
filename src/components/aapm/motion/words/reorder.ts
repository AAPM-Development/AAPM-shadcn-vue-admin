/**
 * Reorder by dragging, for an upright list. While an item is dragged the others only step aside (transform); the order
 * itself changes once, at the drop, through `onMove`, so a framework that owns the list stays in charge of it. With
 * the keyboard: Space or Enter on the handle lifts, the arrows move, Space drops, Escape puts it back.
 */
import { spoken } from './aria'
import { rubberband } from './gesture'
import { play } from './play'

export type Stop = () => void
type Told = 'lifted' | 'moved' | 'dropped' | 'cancelled'

export interface ReorderOptions {
  /** Change your data here. It may return a promise (a server that reorders). Without it the element itself is moved. */
  onMove?: (from: number, to: number) => unknown
  /** What is grabbed: a selector inside each item. An item without one is grabbed anywhere, by mouse and pen only. */
  handle?: string
  /** The sentence for a screen reader. */
  say?: (what: Told, position: number, count: number) => string
}

const SAY: Record<Told, (p: number, n: number) => string> = {
  lifted: (p, n) => `Diangkat, posisi ${p} dari ${n}. Panah atas atau bawah memindahkan, Spasi meletakkan, Escape membatalkan.`,
  moved: (p, n) => `Posisi ${p} dari ${n}.`,
  dropped: (p, n) => `Diletakkan di posisi ${p} dari ${n}.`,
  cancelled: (p, n) => `Dibatalkan, kembali ke posisi ${p} dari ${n}.`,
}

/** Moves the child at `from` so that it ends up at `to`. */
export function moveChild(list: Element, from: number, to: number) {
  const el = list.children[from]
  if (el && from !== to)
    list.insertBefore(el, list.children[to > from ? to + 1 : to] ?? null)
}

const frame = () => new Promise(resolve => requestAnimationFrame(resolve))

export function reorder(list: HTMLElement, options: ReorderOptions = {}): Stop {
  const grips = options.handle ?? '[data-mw-handle]'
  const status = spoken('', true)
  list.after(status)
  const items = () => [...list.children] as HTMLElement[]
  const tell = (what: Told, at: number) => (status.textContent = (options.say ?? ((w, p, n) => SAY[w](p, n)))(what, at + 1, items().length))
  const gripOf = (item: HTMLElement) => item.querySelector<HTMLElement>(grips) ?? item
  /** Lifted with the keyboard: where the item is now, and where it came from. */
  let lifted: { at: number, origin: number } | undefined

  /**
   * Hands the order over and lets everything glide from where it is on screen to where it belongs. Resolves when the
   * list is in its new order (or has stayed in the old one because the data said no).
   */
  async function commit(from: number, to: number): Promise<void> {
    const before = items()
    const seen = new Map(before.map(el => [el, el.getBoundingClientRect()]))
    if (from !== to) {
      const answer = (options.onMove ?? ((a, b) => moveChild(list, a, b)))(from, to)
      if (!items().some((el, i) => el !== before[i])) {
        // A framework renders a moment later, a server after its answer: wait for the list itself, not for a guess.
        await new Promise<void>((resolve) => {
          const watch = new MutationObserver(done)
          function done() {
            watch.disconnect()
            resolve()
          }
          watch.observe(list, { childList: true })
          void Promise.resolve(answer).then(frame, frame).then(frame).then(done)
        })
      }
    }
    delete list.dataset.mwSorting
    for (const el of before)
      el.style.transform = ''
    for (const el of items()) {
      const old = seen.get(el)
      if (!old)
        continue
      const now = el.getBoundingClientRect()
      const run = Math.abs(old.top - now.top) >= 0.5 || Math.abs(old.left - now.left) >= 0.5
        ? play(el, { transform: [`translate(${old.left - now.left}px, ${old.top - now.top}px)`, 'none'] }, { spring: 'settle' })
        : undefined
      if (el.dataset.mwDragging !== undefined && !lifted)
        void Promise.resolve(run?.finished).then(() => delete el.dataset.mwDragging)
    }
  }

  /* ---------- Pointer ---------- */
  let drag: { item: HTMLElement, id: number, from: number, to: number, y: number, boxes: DOMRect[], step: number, started: boolean } | undefined
  const down = (e: PointerEvent) => {
    if (drag || lifted || (e.pointerType === 'mouse' && e.button !== 0) || !(e.target instanceof Element))
      return
    const all = items()
    const item = all.find(el => el.contains(e.target as Node))
    if (!item)
      return
    const grip = e.target.closest(grips)
    if (item.querySelector(grips) ? !(grip && item.contains(grip)) : e.pointerType === 'touch' || e.target.closest('a, button, input, select, textarea, [contenteditable]'))
      return
    drag = { item, id: e.pointerId, from: all.indexOf(item), to: all.indexOf(item), y: e.clientY, boxes: [], step: 0, started: false }
  }
  const move = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id)
      return
    const dy = e.clientY - drag.y
    const all = items()
    if (!drag.started) {
      if (Math.abs(dy) < 4)
        return
      drag.started = true
      drag.boxes = all.map(el => el.getBoundingClientRect())
      const [first, second] = drag.boxes
      drag.step = drag.boxes[drag.from]!.height + (second ? Math.max(0, second.top - first!.bottom) : 0)
      drag.item.dataset.mwDragging = ''
      list.dataset.mwSorting = ''
      list.setPointerCapture?.(drag.id)
    }
    const { boxes, from, item, step } = drag
    const me = boxes[from]!
    const lo = boxes[0]!.top - me.top
    const hi = boxes.at(-1)!.bottom - me.bottom
    const y = dy < lo ? lo + rubberband(dy - lo, 96) : dy > hi ? hi + rubberband(dy - hi, 96) : dy
    const mid = me.top + me.height / 2 + y
    let to = from
    boxes.forEach((b, i) => {
      const centre = b.top + b.height / 2
      if (i < from && mid < centre)
        to = Math.min(to, i)
      else if (i > from && mid > centre)
        to = Math.max(to, i)
    })
    drag.to = to
    item.style.transform = `translateY(${y}px)`
    all.forEach((el, i) => {
      if (el !== item)
        el.style.transform = i > from && i <= to ? `translateY(${-step}px)` : i < from && i >= to ? `translateY(${step}px)` : ''
    })
  }
  const up = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id)
      return
    const { started, from, to } = drag
    drag = undefined
    if (!started)
      return
    // The click that ends a drag is not a click on what lies under the pointer.
    const swallow = (c: Event) => {
      c.stopPropagation()
      c.preventDefault()
    }
    list.addEventListener('click', swallow, { capture: true, once: true })
    setTimeout(() => list.removeEventListener('click', swallow, { capture: true }), 0)
    void commit(from, e.type === 'pointercancel' ? from : to)
  }

  /* ---------- Keyboard ---------- */
  let moving = false
  function put(what: Told) {
    if (!lifted)
      return
    const item = items()[lifted.at]
    tell(what, lifted.at)
    lifted = undefined
    if (item) {
      delete item.dataset.mwDragging
      gripOf(item).setAttribute('aria-pressed', 'false')
    }
  }
  async function step(to: number) {
    if (!lifted || moving)
      return
    moving = true
    const from = lifted.at
    await commit(from, to)
    const item = items()[to]
    if (lifted && item) {
      lifted.at = to
      item.dataset.mwDragging = ''
      gripOf(item).setAttribute('aria-pressed', 'true')
      gripOf(item).focus({ preventScroll: true }) // an element that is moved in the page loses the focus
      item.scrollIntoView?.({ block: 'nearest' })
    }
    moving = false
  }
  const key = (e: KeyboardEvent) => {
    if (!(e.target instanceof HTMLElement) || moving)
      return
    const all = items()
    const item = all.find(el => el.contains(e.target as Node))
    if (!item || e.target !== gripOf(item))
      return
    const at = all.indexOf(item)
    const act = e.key === ' ' || e.key === 'Enter'
    if (!lifted) {
      if (!act)
        return
      e.preventDefault()
      lifted = { at, origin: at }
      item.dataset.mwDragging = ''
      e.target.setAttribute('aria-pressed', 'true')
      tell('lifted', at)
      return
    }
    if (at !== lifted.at)
      return
    if (act) {
      e.preventDefault()
      put('dropped')
    }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      const to = at + (e.key === 'ArrowUp' ? -1 : 1)
      if (to >= 0 && to < all.length)
        void step(to).then(() => lifted && tell('moved', lifted.at))
    }
    else if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation() // not also the dialog around the list
      void step(lifted.origin).then(() => put('cancelled'))
    }
  }
  const out = (e: FocusEvent) => {
    if (lifted && !moving && !(e.relatedTarget instanceof Node && list.contains(e.relatedTarget)))
      put('dropped')
  }

  const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, keydown: key, focusout: out } as const
  for (const [name, fn] of Object.entries(events))
    list.addEventListener(name, fn as EventListener)
  return () => {
    for (const [name, fn] of Object.entries(events))
      list.removeEventListener(name, fn as EventListener)
    status.remove()
    delete list.dataset.mwSorting
    for (const el of items()) {
      el.style.transform = ''
      delete el.dataset.mwDragging
    }
  }
}
