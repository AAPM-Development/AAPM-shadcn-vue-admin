import type { Places } from '../surfaces/shared'

import { spoken } from '../aria'
import { rendered } from '../data/util'
import { play } from '../play'
import { claim, glide, keep, placesOf } from '../surfaces/shared'
import { marker } from '../wayfinding/shared'

type Stop = () => void

export interface DragSelectOptions {
  onChange?: (selected: HTMLElement[]) => void
}
/**
 * A rectangle that picks up what it touches. It starts on empty space, never on a button or a field. Shift keeps what
 * was chosen, Ctrl or Command switches it over. The items (`[data-mw-item]`) are the options of a list box: the arrows
 * walk, Space switches, Shift and an arrow extend, Ctrl+A takes all, Escape none.
 */
export function dragSelect(root: HTMLElement, options: DragSelectOptions = {}): Stop {
  claim(root, 'drag-select')
  const marks = marker()
  const items = () => [...root.querySelectorAll<HTMLElement>('[data-mw-item]')]
  const chosen = new Set<HTMLElement>()
  const frame = document.createElement('span')
  frame.className = 'mw-marquee-box'
  frame.setAttribute('aria-hidden', 'true')
  const placed = !/absolute|fixed|relative|sticky/.test(getComputedStyle(root).position)
  const styled = root.hasAttribute('style')
  if (placed)
    root.style.position = 'relative'
  let drag: { id: number, x: number, y: number, cx: number, cy: number, base: Set<HTMLElement>, swap: boolean, started: boolean } | undefined
  let loop = 0
  let last = ''

  function show(tell = true) {
    const all = items()
    for (const item of chosen) {
      if (!all.includes(item))
        chosen.delete(item)
    }
    all.forEach(item => marks.set(item, 'aria-selected', String(chosen.has(item))))
    const now = all.map(item => chosen.has(item) ? 1 : 0).join('')
    if (tell && now !== last)
      options.onChange?.(all.filter(item => chosen.has(item)))
    last = now
  }
  function rove(to: HTMLElement | undefined, focus = true) {
    if (!to)
      return
    items().forEach(item => marks.set(item, 'tabindex', item === to ? '0' : '-1'))
    if (focus)
      to.focus()
  }
  marks.set(root, 'role', 'listbox')
  marks.set(root, 'aria-multiselectable', 'true')
  items().forEach((item, i) => {
    marks.set(item, 'role', 'option')
    marks.set(item, 'tabindex', i ? '-1' : '0')
    if (item.getAttribute('aria-selected') === 'true')
      chosen.add(item)
  })
  show(false)

  /** From the pointer to the content of the box, scrolled or not. */
  const inside = (cx: number, cy: number) => {
    const box = root.getBoundingClientRect()
    return { x: cx - box.left - root.clientLeft + root.scrollLeft, y: cy - box.top - root.clientTop + root.scrollTop }
  }
  function stretch() {
    if (!drag)
      return
    const to = inside(drag.cx, drag.cy)
    const left = Math.max(0, Math.min(drag.x, to.x))
    const top = Math.max(0, Math.min(drag.y, to.y))
    const right = Math.min(root.scrollWidth, Math.max(drag.x, to.x))
    const bottom = Math.min(root.scrollHeight, Math.max(drag.y, to.y))
    Object.assign(frame.style, { left: `${left}px`, top: `${top}px`, width: `${right - left}px`, height: `${bottom - top}px` })
    chosen.clear()
    drag.base.forEach(item => chosen.add(item))
    for (const item of items()) {
      const box = item.getBoundingClientRect()
      const a = inside(box.left, box.top)
      if (a.x < right && a.x + box.width > left && a.y < bottom && a.y + box.height > top) {
        if (drag.swap && drag.base.has(item))
          chosen.delete(item)
        else
          chosen.add(item)
      }
    }
    show()
  }
  /** Near an edge the box scrolls along, for as long as the pointer stays there. */
  function edge() {
    loop = 0
    if (!drag?.started)
      return
    const box = root.getBoundingClientRect()
    const by = drag.cy > box.bottom - 24 ? 8 : drag.cy < box.top + 24 ? -8 : 0
    const before = root.scrollTop
    root.scrollTop += by
    if (root.scrollTop === before)
      return
    stretch()
    loop = requestAnimationFrame(edge)
  }
  const down = (event: PointerEvent) => {
    if (event.button > 0 || event.pointerType === 'touch' || !(event.target instanceof Element) || event.target.closest('a, button, input, select, textarea, label'))
      return
    const item = event.target.closest<HTMLElement>('[data-mw-item]')
    const keepOld = event.shiftKey || event.ctrlKey || event.metaKey
    if (item) {
      if (!keepOld)
        chosen.clear()
      if (event.ctrlKey || event.metaKey ? chosen.has(item) : false)
        chosen.delete(item)
      else
        chosen.add(item)
      rove(item)
      show()
      return
    }
    const at = inside(event.clientX, event.clientY)
    drag = { id: event.pointerId, ...at, cx: event.clientX, cy: event.clientY, base: new Set(keepOld ? chosen : []), swap: event.ctrlKey || event.metaKey, started: false }
  }
  const move = (event: PointerEvent) => {
    if (drag?.id !== event.pointerId)
      return
    drag.cx = event.clientX
    drag.cy = event.clientY
    if (!drag.started) {
      const at = inside(event.clientX, event.clientY)
      if (Math.hypot(at.x - drag.x, at.y - drag.y) < 4)
        return
      drag.started = true
      root.setPointerCapture?.(event.pointerId)
      root.append(frame)
    }
    stretch()
    loop ||= requestAnimationFrame(edge)
  }
  const up = (event: PointerEvent) => {
    if (drag?.id !== event.pointerId)
      return
    const { started, base } = drag
    drag = undefined
    cancelAnimationFrame(loop)
    loop = 0
    if (started) {
      const going = play(frame, { opacity: [1, 0] }, { duration: 110, ease: 'linear', calm: 'out' })
      void going.finished.then(() => !drag && frame.remove())
    }
    else if (!base.size) {
      chosen.clear()
      show()
    }
  }
  const key = (event: KeyboardEvent) => {
    const all = items()
    const at = all.indexOf(event.target as HTMLElement)
    if (at < 0)
      return
    const item = all[at]!
    const next = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[event.key]
    if (next !== undefined) {
      const to = all[Math.max(0, Math.min(all.length - 1, next))]!
      if (event.shiftKey) {
        chosen.add(item)
        chosen.add(to)
      }
      rove(to)
    }
    else if (event.key === ' ') {
      if (!chosen.delete(item))
        chosen.add(item)
    }
    else if (event.key.toLowerCase() === 'a' && (event.ctrlKey || event.metaKey)) {
      all.forEach(one => chosen.add(one))
    }
    else if (event.key === 'Escape' && chosen.size) {
      chosen.clear()
    }
    else {
      return
    }
    event.preventDefault()
    show()
  }
  const listeners = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, keydown: key } as const
  for (const [name, listen] of Object.entries(listeners))
    root.addEventListener(name, listen as EventListener)
  return keep(root, 'drag-select', () => {
    cancelAnimationFrame(loop)
    drag = undefined
    for (const [name, listen] of Object.entries(listeners))
      root.removeEventListener(name, listen as EventListener)
    frame.remove()
    if (placed)
      root.style.position = ''
    if (!styled && !root.getAttribute('style'))
      root.removeAttribute('style')
    marks.restore()
  })
}

export interface CardMove { card: HTMLElement, from: HTMLElement, to: HTMLElement, fromIndex: number, index: number }
type Told = 'lifted' | 'moved' | 'dropped' | 'cancelled'
export interface DragBetweenOptions {
  /** Change your data here; it may return a promise. Without it the card itself is moved. */
  onMove?: (move: CardMove) => unknown
  say?: (what: Told, list: string, position: number, count: number) => string
}
const SAY: Record<Told, (list: string, p: number, n: number) => string> = {
  lifted: (list, p, n) => `Diangkat dari ${list}, posisi ${p} dari ${n}. Panah memindahkan, Spasi meletakkan, Escape membatalkan.`,
  moved: (list, p, n) => `${list}, posisi ${p} dari ${n}.`,
  dropped: (list, p, n) => `Diletakkan di ${list}, posisi ${p} dari ${n}.`,
  cancelled: (list, p, n) => `Dibatalkan, kembali ke ${list}, posisi ${p} dari ${n}.`,
}

/**
 * Cards that move between columns. A gap opens where the card would land and the others step aside; the order itself
 * changes once, at the drop, through `onMove`, so whoever owns the lists stays in charge of them. With the keyboard:
 * Space lifts, up and down move in the list, left and right go to the next one, Space drops, Escape puts it back.
 * Lists are `[data-mw-list]` (named by `aria-label`), cards `[data-mw-card]`.
 */
export function dragBetween(board: HTMLElement, options: DragBetweenOptions = {}): Stop {
  claim(board, 'kanban')
  const marks = marker()
  const status = spoken('', true)
  board.after(status)
  const lists = () => [...board.querySelectorAll<HTMLElement>('[data-mw-list]')]
  const cards = (list: Element) => [...list.querySelectorAll<HTMLElement>('[data-mw-card]')]
  const nameOf = (list: Element) => list.getAttribute('aria-label') ?? `kolom ${lists().indexOf(list as HTMLElement) + 1}`
  const tell = (what: Told, list: HTMLElement, at: number) => (status.textContent = (options.say ?? ((w, l, p, n) => SAY[w](l, p, n)))(what, nameOf(list), at + 1, cards(list).length))
  const gap = document.createElement('div')
  gap.setAttribute('aria-hidden', 'true')
  gap.className = 'mw-card-gap'
  let busy = false
  function name() {
    for (const card of cards(board)) {
      marks.set(card, 'tabindex', '0')
      marks.set(card, 'aria-roledescription', 'kartu yang bisa dipindah')
    }
  }
  name()

  /** Hands the new place over, waits until the page shows it, and lets every card glide there. */
  async function commit(move: CardMove, seen: Places) {
    const { card, to, index } = move
    const waiting = [move.from, to].map(list => cards(list).length)
    if (options.onMove) {
      const answer = options.onMove(move)
      if (cards(to).length === waiting[1] && cards(to)[index] !== card)
        await Promise.race([rendered(to, answer), rendered(move.from, answer)])
    }
    else {
      const others = cards(to).filter(one => one !== card)
      if (others[index])
        others[index].before(card)
      else if (others.length)
        others.at(-1)!.after(card)
      else
        to.append(card)
    }
    name()
    // A framework may have made a new element for the card: what stands at its place takes over the glide.
    const now = cards(to)[index]
    if (now && now !== card && !card.isConnected)
      seen.set(now, seen.get(card)!)
    glide(seen)
    return now ?? card
  }

  /* ---------- Pointer ---------- */
  let drag: { card: HTMLElement, id: number, x: number, y: number, box?: DOMRect, from: HTMLElement, fromIndex: number, list: HTMLElement, index: number, style: string | null } | undefined
  const down = (event: PointerEvent) => {
    if (drag || busy || event.button > 0 || !(event.target instanceof Element) || event.target.closest('a, button, input, select, textarea'))
      return
    const card = event.target.closest<HTMLElement>('[data-mw-card]')
    const from = card?.closest<HTMLElement>('[data-mw-list]')
    if (!card || !from)
      return
    const at = cards(from).indexOf(card)
    drag = { card, id: event.pointerId, x: event.clientX, y: event.clientY, from, fromIndex: at, list: from, index: at, style: card.getAttribute('style') }
  }
  function open(list: HTMLElement, index: number) {
    const others = cards(list).filter(one => one !== drag!.card)
    const seen = placesOf(lists().flatMap(cards).filter(one => one !== drag!.card))
    if (others[index])
      others[index].before(gap)
    else if (others.length)
      others.at(-1)!.after(gap)
    else
      list.append(gap)
    glide(seen, { spring: 'snap' })
  }
  const move = (event: PointerEvent) => {
    if (drag?.id !== event.pointerId)
      return
    const dx = event.clientX - drag.x
    const dy = event.clientY - drag.y
    if (!drag.box) {
      if (Math.hypot(dx, dy) < 5)
        return
      const box = drag.box = drag.card.getBoundingClientRect()
      gap.style.height = `${box.height}px`
      board.setPointerCapture?.(event.pointerId)
      board.setAttribute('data-mw-sorting', '')
      open(drag.from, drag.fromIndex)
      drag.card.setAttribute('data-mw-dragging', '')
      Object.assign(drag.card.style, { position: 'fixed', left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, margin: '0', zIndex: '50', pointerEvents: 'none' })
      // A transformed ancestor makes `fixed` relative to itself: correct for wherever it really landed.
      const landed = drag.card.getBoundingClientRect()
      drag.card.style.left = `${box.left * 2 - landed.left}px`
      drag.card.style.top = `${box.top * 2 - landed.top}px`
    }
    drag.card.style.transform = `translate(${dx}px, ${dy}px)`
    const cx = drag.box.left + drag.box.width / 2 + dx
    const cy = drag.box.top + drag.box.height / 2 + dy
    const list = lists().map(one => ({ one, box: one.getBoundingClientRect() })).sort((a, b) => Math.abs(a.box.left + a.box.width / 2 - cx) - Math.abs(b.box.left + b.box.width / 2 - cx))[0]!.one
    const others = cards(list).filter(one => one !== drag!.card)
    let index = others.findIndex((one) => {
      const box = one.getBoundingClientRect()
      return cy < box.top + box.height / 2
    })
    if (index < 0)
      index = others.length
    if (list !== drag.list || index !== drag.index) {
      drag.list = list
      drag.index = index
      open(list, index)
    }
  }
  const up = (event: PointerEvent) => {
    if (drag?.id !== event.pointerId)
      return
    const { card, from, fromIndex, box, style } = drag
    const back = event.type === 'pointercancel'
    const list = back ? from : drag.list
    const index = back ? fromIndex : drag.index
    drag = undefined
    if (!box)
      return
    const seen = placesOf(lists().flatMap(cards))
    gap.remove()
    board.removeAttribute('data-mw-sorting')
    card.removeAttribute('data-mw-dragging')
    if (style === null)
      card.removeAttribute('style')
    else
      card.setAttribute('style', style)
    if (list === from && index === fromIndex) {
      glide(seen)
      return
    }
    busy = true
    void commit({ card, from, to: list, fromIndex, index }, seen).finally(() => (busy = false))
  }

  /* ---------- Keyboard ---------- */
  let lifted: { list: number, at: number, home: [number, number] } | undefined
  async function step(toList: number, toIndex: number) {
    if (!lifted || busy)
      return
    const all = lists()
    const from = all[lifted.list]!
    const to = all[toList]
    const card = cards(from)[lifted.at]
    if (!to || !card)
      return
    const room = cards(to).length - (to === from ? 1 : 0)
    const index = Math.max(0, Math.min(room, toIndex))
    if (to === from && index === lifted.at)
      return
    busy = true
    card.removeAttribute('data-mw-dragging')
    const now = await commit({ card, from, to, fromIndex: lifted.at, index }, placesOf(all.flatMap(cards)))
    busy = false
    lifted = { ...lifted, list: toList, at: index }
    now.setAttribute('data-mw-dragging', '')
    now.focus({ preventScroll: true })
    now.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }
  function put(what: Told) {
    if (!lifted)
      return
    const list = lists()[lifted.list]!
    cards(list)[lifted.at]?.removeAttribute('data-mw-dragging')
    tell(what, list, lifted.at)
    lifted = undefined
  }
  const key = async (event: KeyboardEvent) => {
    const card = event.target as HTMLElement
    if (!card.matches?.('[data-mw-card]') || busy)
      return
    const list = lists().findIndex(one => one.contains(card))
    const act = event.key === ' ' || event.key === 'Enter'
    if (!lifted) {
      if (!act)
        return
      event.preventDefault()
      const at = cards(lists()[list]!).indexOf(card)
      lifted = { list, at, home: [list, at] }
      card.setAttribute('data-mw-dragging', '')
      tell('lifted', lists()[list]!, at)
      return
    }
    const to: [number, number] | undefined = { ArrowUp: [lifted.list, lifted.at - 1], ArrowDown: [lifted.list, lifted.at + 1], ArrowLeft: [lifted.list - 1, lifted.at], ArrowRight: [lifted.list + 1, lifted.at] }[event.key] as [number, number] | undefined
    if (!act && !to && event.key !== 'Escape')
      return
    event.preventDefault()
    event.stopPropagation()
    if (act) {
      put('dropped')
    }
    else if (event.key === 'Escape') {
      await step(...lifted.home)
      put('cancelled')
    }
    else {
      await step(...to!)
      if (lifted)
        tell('moved', lists()[lifted.list]!, lifted.at)
    }
  }
  const out = (event: FocusEvent) => {
    if (lifted && !busy && !(event.relatedTarget instanceof Node && board.contains(event.relatedTarget)))
      put('dropped')
  }
  const press = (event: KeyboardEvent) => void key(event)
  const listeners = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, keydown: press, focusout: out } as const
  for (const [event, listen] of Object.entries(listeners))
    board.addEventListener(event, listen as EventListener)
  return keep(board, 'kanban', () => {
    if (drag) {
      drag.card.removeAttribute('data-mw-dragging')
      if (drag.style === null)
        drag.card.removeAttribute('style')
      else
        drag.card.setAttribute('style', drag.style)
    }
    drag = undefined
    put('dropped')
    for (const [event, listen] of Object.entries(listeners))
      board.removeEventListener(event, listen as EventListener)
    gap.remove()
    status.remove()
    board.removeAttribute('data-mw-sorting')
    marks.restore()
  })
}
