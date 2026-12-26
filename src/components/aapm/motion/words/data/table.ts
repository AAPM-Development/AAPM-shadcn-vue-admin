/**
 * Words for a working table: sort by a header, open the detail of a row, act on the ticked rows, set a column's width.
 * Each listens on the table itself, so rows a framework adds, removes or renders again need no second call.
 */
import type { Playing } from '../play'

import { spoken } from '../aria'
import { DURATION, play } from '../play'
import { arrange, freshId, parseNumber, rendered } from './util'

type Stop = () => void

/* ---------- sort-rows ---------- */

export type SortDirection = 'ascending' | 'descending'
export interface SortOptions {
  /** The page or the server sorts (it may return a promise). The word then only animates the new order. */
  onSort?: (column: number, direction: SortDirection) => unknown
  /** Most rows on screen that still glide. With more, the order simply changes. Default 40. */
  limit?: number
  /** The sentence for a screen reader. */
  say?: (column: string, direction: SortDirection) => string
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agu', 'sep', 'okt', 'nov', 'des']
/** ISO, `12/12/2026`, `12-12-2026` and `12 Des 2026` (the year may be left out). NaN when it is none of them. */
export function parseDate(text: string): number {
  const value = text.trim()
  const dmy = value.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/)
  if (dmy)
    return Date.UTC(Number(dmy[3]) + (dmy[3]!.length === 2 ? 2000 : 0), Number(dmy[2]) - 1, Number(dmy[1]))
  const named = value.match(/^(\d{1,2})\s+([a-z]{3})[a-z]*\.?(?:\s+(\d{4}))?/i)
  if (named) {
    const month = MONTHS.indexOf(named[2]!.toLowerCase().replace('agt', 'agu').replace('may', 'mei').replace('aug', 'agu').replace('oct', 'okt').replace('dec', 'des'))
    if (month >= 0)
      return Date.UTC(Number(named[3] ?? new Date().getFullYear()), month, Number(named[1]))
  }
  return Date.parse(value)
}

const COLLATOR = new Intl.Collator('id', { numeric: true, sensitivity: 'base' })
type Read = (cell: HTMLTableCellElement | undefined) => number | string
const READ: Record<string, Read> = {
  number: (cell) => {
    const given = cell?.dataset.mwValue
    return given !== undefined && given.trim() !== '' && Number.isFinite(Number(given)) ? Number(given) : parseNumber(given ?? cell?.textContent ?? '')
  },
  date: cell => parseDate(cell?.dataset.mwValue ?? cell?.querySelector('time')?.dateTime ?? cell?.textContent ?? ''),
  text: cell => (cell?.dataset.mwValue ?? cell?.textContent ?? '').trim(),
}
const empty = (value: number | string) => (typeof value === 'number' ? Number.isNaN(value) : value === '')

/**
 * Sort by a header. Each sortable `<th data-mw-sort data-mw-type="number|date|text">` holds one `<button>`; a cell may
 * give its real value in `data-mw-value`. A `tr[data-mw-detail]` travels with the row above it. Empty cells go last
 * in both directions and equal rows keep their order.
 */
export function sortable(table: HTMLTableElement, options: SortOptions = {}): Stop {
  const limit = options.limit ?? 40
  const status = spoken('', true)
  table.after(status)
  const runs = new Map<HTMLElement, Playing>()
  let turn = 0

  /** Rows of the body in sorted order, every detail row behind its own row. */
  function sorted(tbody: HTMLTableSectionElement, column: number, type: string, direction: SortDirection): HTMLTableRowElement[] {
    const groups: { rows: HTMLTableRowElement[], value: number | string }[] = []
    const read = READ[type] ?? READ.text!
    for (const row of tbody.rows) {
      if (row.hasAttribute('data-mw-detail') && groups.length)
        groups.at(-1)!.rows.push(row)
      else
        groups.push({ rows: [row], value: read(row.cells[column]) })
    }
    const way = direction === 'ascending' ? 1 : -1
    groups.sort((a, b) => {
      if (empty(a.value) || empty(b.value))
        return Number(empty(a.value)) - Number(empty(b.value))
      return way * (typeof a.value === 'number' ? a.value - (b.value as number) : COLLATOR.compare(a.value, b.value as string))
    })
    return groups.flatMap(group => group.rows)
  }

  /** Lets the rows on screen glide from where they were seen to where they are now. */
  function glide(tbody: HTMLTableSectionElement, seen: Map<HTMLTableRowElement, DOMRect>) {
    for (const run of runs.values())
      run.cancel()
    runs.clear()
    if (!seen.size)
      return
    const tall = typeof innerHeight === 'number' ? innerHeight : 800
    const moves: [HTMLTableRowElement, number][] = []
    for (const row of tbody.rows) {
      const old = seen.get(row)
      if (!old)
        continue
      const now = row.getBoundingClientRect()
      if (!now.height || now.bottom < 0 || now.top > tall)
        continue
      moves.push([row, Math.max(-tall, Math.min(tall, old.top - now.top))])
      if (moves.length > limit)
        return
    }
    for (const [row, dy] of moves) {
      if (Math.abs(dy) < 0.5)
        continue
      const run = play(row, { transform: [`translateY(${dy}px)`, 'none'] }, { spring: 'settle' })
      runs.set(row, run)
      void run.finished.then(() => runs.get(row) === run && runs.delete(row))
    }
  }

  async function sort(th: HTMLTableCellElement, name: string) {
    const tbody = table.tBodies[0]
    if (!tbody)
      return
    const was = th.getAttribute('aria-sort')
    const direction: SortDirection = was === 'ascending' ? 'descending' : was === 'descending' ? 'ascending' : th.dataset.mwSort === 'desc' ? 'descending' : 'ascending'
    const others = [...table.querySelectorAll<HTMLElement>('th[aria-sort]')].filter(other => other !== th).map(other => [other, other.getAttribute('aria-sort')!] as const)
    for (const [other] of others)
      other.removeAttribute('aria-sort')
    th.setAttribute('aria-sort', direction)
    const mine = ++turn
    // Measured with the glides of the last sort still running: a second sort starts from what is on screen.
    const seen = new Map<HTMLTableRowElement, DOMRect>()
    if (tbody.rows.length <= 400) {
      for (const row of tbody.rows)
        seen.set(row, row.getBoundingClientRect())
    }
    if (options.onSort) {
      table.setAttribute('aria-busy', 'true')
      let failed = false
      const answer = Promise.resolve().then(() => options.onSort!(th.cellIndex, direction)).catch(() => (failed = true))
      await rendered(tbody, answer)
      if (mine !== turn)
        return
      table.removeAttribute('aria-busy')
      if (failed) {
        // The order did not change, so the header must not say it did.
        if (was)
          th.setAttribute('aria-sort', was)
        else
          th.removeAttribute('aria-sort')
        for (const [other, value] of others)
          other.setAttribute('aria-sort', value)
        return
      }
    }
    else {
      arrange(tbody, sorted(tbody, th.cellIndex, th.dataset.mwType ?? 'text', direction))
    }
    glide(table.tBodies[0] ?? tbody, seen)
    status.textContent = (options.say ?? ((column, way) => `Diurutkan menurut ${column}, ${way === 'ascending' ? 'naik' : 'turun'}.`))(name, direction)
  }

  const click = (event: Event) => {
    const button = (event.target as Element).closest?.('th[data-mw-sort] > button')
    const th = button?.parentElement as HTMLTableCellElement | null | undefined
    if (button && th && th.closest('table') === table)
      void sort(th, button.textContent?.trim() ?? '')
  }
  table.addEventListener('click', click)
  return () => {
    turn++
    table.removeEventListener('click', click)
    for (const run of runs.values())
      run.cancel()
    runs.clear()
    status.remove()
  }
}

/* ---------- row-expand ---------- */

/**
 * A button in a row (`[data-mw-expand]`) opens the detail row under it (`tr[data-mw-detail]`, `hidden` while closed).
 * The cell of the detail row holds one wrapper with one child: the wrapper unfolds (CSS, `.mw-row-expand`).
 * `data-mw-single` on the table keeps one detail open at a time.
 */
export function rowExpand(table: HTMLElement): Stop {
  /** What we added, to take it away again: the ids of detail rows and the aria attributes of buttons. */
  const named = new WeakSet<Element>()
  const marked = new WeakMap<Element, Set<string>>()
  const closing = new Map<HTMLElement, () => void>()
  const buttons = () => [...table.querySelectorAll<HTMLElement>('[data-mw-expand]')]
  const detailOf = (button: Element) => {
    const next = button.closest('tr')?.nextElementSibling
    return next instanceof HTMLElement && next.hasAttribute('data-mw-detail') ? next : undefined
  }
  const wrapperOf = (detail: HTMLElement) => detail.querySelector<HTMLElement>(':scope > td > *, :scope > th > *')
  const mark = (button: Element, name: string, value: string) => {
    if (button.getAttribute(name) === value)
      return
    if (!button.hasAttribute(name))
      marked.set(button, (marked.get(button) ?? new Set()).add(name))
    button.setAttribute(name, value)
  }

  function sync() {
    for (const button of buttons()) {
      const detail = detailOf(button)
      if (!detail)
        continue
      if (!detail.id) {
        detail.id = freshId('mw-detail')
        named.add(detail)
      }
      mark(button, 'aria-controls', detail.id)
      mark(button, 'aria-expanded', String(!detail.hidden && !closing.has(detail)))
    }
  }

  function open(button: HTMLElement, detail: HTMLElement) {
    closing.get(detail)?.()
    mark(button, 'aria-expanded', 'true')
    if (!detail.hidden) {
      // Still folding shut: it turns round from where it is.
      detail.removeAttribute('data-mw-folded')
      return
    }
    detail.setAttribute('data-mw-folded', '')
    detail.hidden = false
    void wrapperOf(detail)?.offsetHeight // the folded state must be on screen before it unfolds
    detail.removeAttribute('data-mw-folded')
  }

  function close(button: HTMLElement | undefined, detail: HTMLElement) {
    if (button)
      mark(button, 'aria-expanded', 'false')
    if (detail.hidden || closing.has(detail))
      return
    const wrapper = wrapperOf(detail)
    // Focus inside a detail that closes goes back to the button that owns it, never to the page.
    if (detail.contains(document.activeElement))
      button?.focus({ preventScroll: true })
    if (!wrapper) {
      detail.hidden = true
      return
    }
    detail.setAttribute('data-mw-folded', '')
    const time = Number.parseFloat(getComputedStyle(wrapper).transitionDuration) * 1000 || 0
    const end = (event?: Event) => {
      if (event && (event.target !== wrapper || (event as TransitionEvent).propertyName !== 'grid-template-rows'))
        return
      forget()
      detail.hidden = true
      detail.removeAttribute('data-mw-folded')
    }
    const timer = setTimeout(end, time + 80)
    function forget() {
      clearTimeout(timer)
      wrapper!.removeEventListener('transitionend', end)
      closing.delete(detail)
    }
    wrapper.addEventListener('transitionend', end)
    closing.set(detail, forget)
  }

  const click = (event: Event) => {
    const button = (event.target as Element).closest?.<HTMLElement>('[data-mw-expand]')
    const detail = button && table.contains(button) ? detailOf(button) : undefined
    if (!button || !detail)
      return
    if (!detail.hidden && !closing.has(detail)) {
      close(button, detail)
      return
    }
    if (table.hasAttribute('data-mw-single')) {
      for (const other of buttons()) {
        const theirs = detailOf(other)
        if (theirs && theirs !== detail)
          close(other, theirs)
      }
    }
    open(button, detail)
  }

  sync()
  const watch = new MutationObserver(sync)
  watch.observe(table, { childList: true, subtree: true })
  table.addEventListener('click', click)
  return () => {
    watch.disconnect()
    table.removeEventListener('click', click)
    for (const [detail, forget] of [...closing]) {
      forget()
      detail.hidden = true
      detail.removeAttribute('data-mw-folded')
    }
    for (const button of buttons()) {
      for (const name of marked.get(button) ?? [])
        button.removeAttribute(name)
      marked.delete(button)
    }
    for (const detail of table.querySelectorAll('[data-mw-detail]')) {
      if (named.has(detail))
        detail.removeAttribute('id')
    }
  }
}

/* ---------- bulk-bar ---------- */

export interface BulkOptions {
  /** The text of the count. Default: "3 dipilih". */
  label?: (count: number) => string
  /** What a screen reader hears when the selection is emptied. */
  cleared?: string
  onChange?: (selected: HTMLInputElement[]) => void
}

/**
 * The bar of actions for ticked rows. Checkboxes are `input[data-mw-select]` inside `scope`, the master box is
 * `input[data-mw-select-all]`, the count is written into `[data-mw-count]` inside the bar. Shift+click (or Shift+Space)
 * takes the range from the last box touched, Escape empties the selection. The bar never takes the focus, and gives
 * it back to the table when it leaves with the focus inside.
 */
export function bulkBar(bar: HTMLElement, scope: HTMLElement, options: BulkOptions = {}): Stop {
  const label = options.label ?? (count => `${count} dipilih`)
  const status = spoken('', true)
  bar.after(status)
  const counter = () => bar.querySelector<HTMLElement>('[data-mw-count]')
  const found = { inert: bar.inert, open: bar.hasAttribute('data-mw-open'), text: counter()?.textContent }
  const every = () => [...scope.querySelectorAll<HTMLInputElement>('input[data-mw-select]')]
  const master = () => scope.querySelector<HTMLInputElement>('input[data-mw-select-all]')
  const rowOf = (box: Element) => box.closest('tr, li, [data-mw-row]')
  let anchor: HTMLInputElement | undefined
  let count = -1
  let run: Playing | undefined
  let batch = false

  /** Where the bar is on screen, as the first frame of whatever it does next. */
  const now = (opacity: number, transform: string) => {
    if (!run)
      return { opacity, transform }
    const style = getComputedStyle(bar)
    const seen = { opacity: Number(style.opacity), transform: style.transform && style.transform !== 'none' ? style.transform : 'none' }
    run.cancel()
    run = undefined
    return Number.isFinite(seen.opacity) ? seen : { opacity, transform }
  }

  function show() {
    const from = now(0, 'translateY(12px)')
    bar.inert = false
    bar.setAttribute('data-mw-open', '')
    const mine = (run = play(bar, [from, { opacity: 1, transform: 'none' }], { duration: DURATION.base, calm: 'in' }))
    void mine.finished.then(() => run === mine && (run = undefined))
  }

  function hide(animated: boolean) {
    if (bar.contains(document.activeElement))
      (master() ?? (anchor?.isConnected ? anchor : every()[0]))?.focus({ preventScroll: true })
    bar.inert = true
    if (!animated) {
      bar.removeAttribute('data-mw-open')
      return
    }
    const from = now(1, 'none')
    const mine = (run = play(bar, [from, { opacity: 0, transform: 'translateY(8px)' }], { duration: DURATION.exit, ease: 'exit', calm: 'out', fill: 'forwards' }))
    void mine.finished.then(() => {
      if (run !== mine)
        return
      bar.removeAttribute('data-mw-open')
      mine.cancel()
      run = undefined
    })
  }

  function render(announce: boolean) {
    const all = every()
    const able = all.filter(box => !box.disabled)
    const on = able.filter(box => box.checked)
    for (const box of all)
      rowOf(box)?.toggleAttribute('data-selected', box.checked)
    const lead = master()
    if (lead) {
      lead.checked = on.length > 0 && on.length === able.length
      lead.indeterminate = on.length > 0 && on.length < able.length
    }
    if (on.length === count)
      return
    const was = count
    count = on.length
    // While the bar sinks it keeps its last count: "0 dipilih" is never shown.
    const text = counter()
    if (count && text)
      text.textContent = label(count)
    if (count && was <= 0)
      show()
    else if (!count)
      hide(was > 0)
    if (announce) {
      status.textContent = count ? label(count) : (options.cleared ?? 'Pilihan dikosongkan.')
      options.onChange?.(on)
    }
  }

  /** Ticks or clears boxes as a person would, so a framework bound to them hears it. */
  function set(boxes: HTMLInputElement[], checked: boolean) {
    batch = true
    for (const box of boxes) {
      if (box.disabled || box.checked === checked)
        continue
      box.checked = checked
      box.dispatchEvent(new Event('change', { bubbles: true }))
    }
    batch = false
  }

  const click = (event: MouseEvent) => {
    const box = event.target as HTMLInputElement
    if (!box.matches?.('input[data-mw-select]'))
      return
    if (event.shiftKey && anchor?.isConnected && anchor !== box) {
      const all = every()
      const [a, b] = [all.indexOf(anchor), all.indexOf(box)].sort((x, y) => x - y) as [number, number]
      if (a >= 0)
        set(all.slice(a, b + 1), box.checked)
    }
    anchor = box
  }
  const change = (event: Event) => {
    const box = event.target as HTMLInputElement
    if (batch || !box.matches?.('input[data-mw-select], input[data-mw-select-all]'))
      return
    if (box.matches('[data-mw-select-all]'))
      set(every(), box.checked)
    render(true)
  }
  const keydown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || count <= 0)
      return
    set(every(), false)
    render(true)
  }
  const watch = new MutationObserver(() => render(false))
  watch.observe(scope, { childList: true, subtree: true })
  scope.addEventListener('click', click)
  scope.addEventListener('change', change)
  scope.addEventListener('keydown', keydown)
  bar.addEventListener('keydown', keydown)
  render(false)
  return () => {
    watch.disconnect()
    scope.removeEventListener('click', click)
    scope.removeEventListener('change', change)
    scope.removeEventListener('keydown', keydown)
    bar.removeEventListener('keydown', keydown)
    run?.cancel()
    status.remove()
    bar.inert = found.inert
    bar.toggleAttribute('data-mw-open', found.open)
    const text = counter()
    if (text && found.text != null)
      text.textContent = found.text
    for (const box of every())
      rowOf(box)?.removeAttribute('data-selected')
  }
}

/* ---------- col-resize ---------- */

export interface ResizeOptions {
  /** Narrowest and widest a column may get, in px. Default 64 and 960. */
  min?: number
  max?: number
  /** Remembers the widths in localStorage under this key. */
  storageKey?: string
  /** The name of a grip for a screen reader. Default: "Lebar kolom Kandang". */
  label?: (column: string) => string
  onResize?: (widths: number[]) => void
}

/**
 * A grip at the end of every header cell sets the width of its column: drag it, or focus it and press the arrows
 * (16 px, with Shift 64), Home for the narrowest, Enter or a double click to fit the content. The word keeps the table
 * at `table-layout: fixed` with a `<colgroup>` of its own, so a change is one style write and nothing animates.
 */
export function resizeColumns(table: HTMLTableElement, options: ResizeOptions = {}): Stop {
  const min = options.min ?? 64
  const max = options.max ?? 960
  const label = options.label ?? (column => `Lebar kolom ${column}`)
  const found = { layout: table.style.tableLayout, width: table.style.width, styled: table.hasAttribute('style') }
  const heads = () => [...(table.querySelector('thead > tr')?.children ?? [])] as HTMLTableCellElement[]
  const grips = () => [...table.querySelectorAll<HTMLElement>('[data-mw-grip]')]
  const clamp = (width: number) => Math.round(Math.max(min, Math.min(max, width)))
  let group: HTMLElement | undefined
  let widths: number[] = []
  let drag: { index: number, x: number, from: number, grip: HTMLElement, id: number } | undefined

  function stored(count: number): number[] | undefined {
    if (!options.storageKey)
      return undefined
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(options.storageKey) ?? 'null')
      return Array.isArray(saved) && saved.length === count && saved.every(n => typeof n === 'number' && n > 0) ? saved.map(clamp) : undefined
    }
    catch {
      return undefined
    }
  }
  function commit() {
    options.onResize?.([...widths])
    if (!options.storageKey)
      return
    try {
      localStorage.setItem(options.storageKey, JSON.stringify(widths))
    }
    catch {
      // Private mode or a full store: the widths still hold for this visit.
    }
  }

  function apply() {
    if (!group)
      return
    widths.forEach((width, i) => ((group!.children[i] as HTMLElement | undefined)?.style.setProperty('width', `${width}px`)))
    table.style.width = `${widths.reduce((sum, width) => sum + width, 0)}px`
    for (const grip of grips()) {
      const width = widths[(grip.parentElement as HTMLTableCellElement).cellIndex]
      if (width !== undefined && grip.getAttribute('aria-valuenow') !== String(width))
        grip.setAttribute('aria-valuenow', String(width))
    }
  }

  /** Puts back whatever a re-render took away: the colgroup, the fixed layout, a grip in every header cell. */
  function ensure() {
    const cells = heads()
    if (!cells.length)
      return
    if (!group?.isConnected || group.children.length !== cells.length) {
      group?.remove()
      if (widths.length !== cells.length)
        widths = stored(cells.length) ?? cells.map(cell => clamp(cell.getBoundingClientRect().width))
      group = document.createElement('colgroup')
      group.setAttribute('data-mw-cols', '')
      group.append(...cells.map(() => document.createElement('col')))
      const caption = table.querySelector(':scope > caption')
      if (caption)
        caption.after(group)
      else
        table.prepend(group)
      table.style.tableLayout = 'fixed'
    }
    for (const cell of cells) {
      if (cell.querySelector(':scope > [data-mw-grip]'))
        continue
      const name = cell.textContent?.trim() ?? ''
      const grip = document.createElement('span')
      for (const [key, value] of Object.entries({ 'data-mw-grip': '', 'role': 'separator', 'aria-orientation': 'vertical', 'tabindex': '0', 'aria-label': label(name), 'aria-valuemin': String(min), 'aria-valuemax': String(max) }))
        grip.setAttribute(key, value)
      cell.append(grip)
    }
    apply()
  }

  function resize(index: number, width: number) {
    const next = clamp(width)
    if (widths[index] === undefined || widths[index] === next)
      return false
    widths[index] = next
    apply()
    return true
  }

  /** The width at which the widest cell of the column just fits. */
  function fit(index: number) {
    const col = group?.children[index] as HTMLElement | undefined
    if (!col)
      return
    const rest = widths.reduce((sum, width, i) => sum + (i === index ? 0 : width), 0)
    col.style.width = '0px'
    table.style.width = `${rest}px`
    let wide = 0
    for (const row of [...table.rows].slice(0, 200))
      wide = Math.max(wide, row.cells[index]?.scrollWidth ?? 0)
    widths[index] = clamp(wide ? wide + 2 : widths[index]!)
    apply()
    commit()
  }

  const gripOf = (event: Event) => {
    const grip = (event.target as Element).closest?.<HTMLElement>('[data-mw-grip]')
    return grip && grip.closest('table') === table ? grip : undefined
  }
  const indexOf = (grip: HTMLElement) => (grip.parentElement as HTMLTableCellElement).cellIndex

  const move = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id)
      return
    const way = getComputedStyle(table).direction === 'rtl' ? -1 : 1
    resize(drag.index, drag.from + (event.clientX - drag.x) * way)
  }
  function drop(keep: boolean) {
    if (!drag)
      return
    const { grip, id, index, from } = drag
    drag = undefined
    grip.removeEventListener('pointermove', move)
    grip.removeEventListener('pointerup', up)
    grip.removeEventListener('pointercancel', cancel)
    if (grip.hasPointerCapture?.(id))
      grip.releasePointerCapture(id)
    table.removeAttribute('data-mw-resizing')
    if (!keep)
      resize(index, from)
    else if (widths[index] !== from)
      commit()
  }
  function up() {
    drop(true)
  }
  function cancel() {
    drop(false)
  }
  const down = (event: PointerEvent) => {
    const grip = gripOf(event)
    if (!grip || event.button > 0 || drag)
      return
    event.preventDefault() // no text selection, no drag of the header
    const index = indexOf(grip)
    drag = { index, x: event.clientX, from: widths[index] ?? min, grip, id: event.pointerId }
    grip.setPointerCapture?.(event.pointerId)
    grip.addEventListener('pointermove', move)
    grip.addEventListener('pointerup', up)
    grip.addEventListener('pointercancel', cancel)
    table.setAttribute('data-mw-resizing', '')
    grip.focus({ preventScroll: true })
  }
  const keydown = (event: KeyboardEvent) => {
    const grip = gripOf(event)
    if (!grip)
      return
    if (drag) {
      if (event.key === 'Escape')
        drop(false)
      return
    }
    const index = indexOf(grip)
    const way = getComputedStyle(table).direction === 'rtl' ? -1 : 1
    const step = (event.shiftKey ? 64 : 16) * way
    const width = widths[index] ?? min
    if (event.key === 'Enter')
      fit(index)
    else if (resize(index, event.key === 'ArrowRight' ? width + step : event.key === 'ArrowLeft' ? width - step : event.key === 'Home' ? min : event.key === 'End' ? max : width))
      commit()
    else if (!/^(?:Arrow(?:Left|Right)|Home|End)$/.test(event.key))
      return
    event.preventDefault()
  }
  const dblclick = (event: Event) => {
    const grip = gripOf(event)
    if (grip)
      fit(indexOf(grip))
  }

  ensure()
  const watch = new MutationObserver(ensure)
  watch.observe(table, { childList: true, subtree: true })
  table.addEventListener('pointerdown', down)
  table.addEventListener('keydown', keydown)
  table.addEventListener('dblclick', dblclick)
  return () => {
    watch.disconnect()
    drop(false)
    table.removeEventListener('pointerdown', down)
    table.removeEventListener('keydown', keydown)
    table.removeEventListener('dblclick', dblclick)
    for (const grip of grips())
      grip.remove()
    group?.remove()
    table.style.tableLayout = found.layout
    table.style.width = found.width
    if (!found.styled && !table.getAttribute('style'))
      table.removeAttribute('style')
  }
}
