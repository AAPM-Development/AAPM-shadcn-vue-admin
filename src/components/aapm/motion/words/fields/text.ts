import type { Playing } from '../play'

import { spoken } from '../aria'
import { freshId, svgEl } from '../data/util'
import { DURATION, play } from '../play'
import { enter, refuse } from '../refuse'
import { claim, glide, keep, neighbours, placesOf } from '../surfaces/shared'
import { marker } from '../wayfinding/shared'

type Stop = () => void

export interface PeekOptions {
  labels?: { show?: string, hide?: string }
  /** Covers itself again after this many ms. */
  hideAfter?: number
}
/**
 * The eye beside a password. Its slash draws and undraws, the caret stays where it was, and the password covers
 * itself again when the form is sent, when the focus leaves both, and after half a minute.
 */
export function peekPassword(input: HTMLInputElement, button: HTMLButtonElement, options: PeekOptions = {}): Stop {
  claim(input, 'peek-password')
  const { show = 'Tampilkan sandi', hide = 'Sembunyikan sandi' } = options.labels ?? {}
  const marks = marker()
  let timer: ReturnType<typeof setTimeout> | undefined
  let eye: SVGElement | undefined
  const styled = button.hasAttribute('class')
  button.classList.add('mw-peek')
  if (!button.querySelector('svg')) {
    eye = svgEl('svg', { 'viewBox': '0 0 24 24', 'aria-hidden': 'true' })
    eye.append(svgEl('path', { d: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z' }), svgEl('circle', { cx: 12, cy: 12, r: 2.75 }), svgEl('path', { 'data-mw-slash': '', 'd': 'M4 4L20 20', 'pathLength': 1 }))
    button.append(eye)
  }
  function set(open: boolean) {
    clearTimeout(timer)
    const { selectionStart, selectionEnd } = input
    input.type = open ? 'text' : 'password'
    if (document.activeElement === input && selectionStart !== null)
      input.setSelectionRange(selectionStart, selectionEnd)
    // The label names the action, so `aria-pressed` would say it twice; the state is a data attribute for the CSS.
    marks.set(button, 'data-mw-open', open ? '' : null)
    marks.set(button, 'aria-label', open ? hide : show)
    if (open)
      timer = setTimeout(set, options.hideAfter ?? 30_000, false)
  }
  const press = () => set(input.type === 'password')
  // Keeps the caret in the field while the eye is pressed.
  const down = (event: Event) => document.activeElement === input && event.preventDefault()
  const out = (event: FocusEvent) => {
    if (event.relatedTarget !== input && event.relatedTarget !== button && input.type === 'text')
      set(false)
  }
  const send = () => set(false)
  const { form } = input
  button.addEventListener('click', press)
  button.addEventListener('mousedown', down)
  button.addEventListener('focusout', out)
  input.addEventListener('focusout', out)
  form?.addEventListener('submit', send, true)
  set(false)
  return keep(input, 'peek-password', () => {
    set(false)
    button.removeEventListener('click', press)
    button.removeEventListener('mousedown', down)
    button.removeEventListener('focusout', out)
    input.removeEventListener('focusout', out)
    form?.removeEventListener('submit', send, true)
    button.classList.remove('mw-peek')
    if (!styled && !button.classList.length)
      button.removeAttribute('class')
    eye?.remove()
    marks.restore()
  })
}

export type FieldCheck = 'idle' | 'checking' | 'valid' | 'invalid'
interface FieldEntry { timer?: ReturnType<typeof setTimeout>, mark?: SVGElement, note?: HTMLElement, marks: ReturnType<typeof marker>, runs: Playing[] }
const fields = new WeakMap<HTMLElement, FieldEntry>()
/**
 * What a server says about one field. `.mw-field` holds the input and a `[data-mw-slot]` at its end; the page puts its
 * own waiting mark in the slot (`[data-mw-busy]`), which shows once a check takes longer than 300 ms. Then a check
 * draws, or a cross with the message below, tied to the field for a screen reader. `idle` leaves nothing behind.
 */
export function fieldState(field: HTMLElement, state: FieldCheck, message = ''): void {
  const input = field.querySelector<HTMLElement>('input, select, textarea')
  const slot = field.querySelector<HTMLElement>('[data-mw-slot]')
  if (!input || !slot)
    return
  const entry = fields.get(field) ?? { marks: marker(), runs: [] }
  fields.set(field, entry)
  clearTimeout(entry.timer)
  entry.runs.forEach(run => run.finish())
  entry.runs = []
  entry.mark?.remove()
  entry.mark = undefined
  const { marks } = entry
  field.setAttribute('data-mw-state', state)
  field.removeAttribute('data-mw-late')
  marks.set(input, 'aria-busy', state === 'checking' ? 'true' : null)
  marks.set(input, 'aria-invalid', state === 'invalid' ? 'true' : null)
  if (state === 'checking')
    entry.timer = setTimeout(() => field.setAttribute('data-mw-late', ''), 300)

  if (state === 'valid' || state === 'invalid') {
    const svg = entry.mark = svgEl('svg', { 'viewBox': '0 0 20 20', 'aria-hidden': 'true', 'data-mw-mark': state })
    const lines = (state === 'valid' ? ['M4.5 10.5L8.5 14.5L15.5 6'] : ['M6 6L14 14', 'M14 6L6 14']).map(d => svgEl('path', { d, pathLength: 1 }))
    svg.append(...lines)
    slot.append(svg)
    entry.runs = lines.map((line, i) => play(line, { strokeDasharray: ['1 1', '1 1'], strokeDashoffset: [1, 0] }, { duration: DURATION.enter, delay: i * 60, calm: 'in' }))
  }

  const text = state === 'checking' ? '' : message
  if (text && entry.note?.textContent === text) {
    entry.note.setAttribute('data-mw-tone', state)
    return
  }
  const around = placesOf(neighbours(field))
  if (text) {
    let { note } = entry
    if (!note) {
      note = entry.note = document.createElement('p')
      note.id = freshId('mw-note')
      note.className = 'mw-field-note'
      note.setAttribute('role', 'status')
      field.append(note)
      const known = input.getAttribute('aria-describedby')
      marks.set(input, 'aria-describedby', known ? `${known} ${note.id}` : note.id)
    }
    note.textContent = text
    note.setAttribute('data-mw-tone', state)
    entry.runs.push(play(note, { opacity: [0, 1], transform: ['translateY(-4px)', 'none'] }, { calm: 'in' }))
  }
  else if (entry.note) {
    entry.note.remove()
    entry.note = undefined
    marks.set(input, 'aria-describedby', input.getAttribute('aria-describedby')?.replace(/\s*mw-note-\S+/, '') || null)
  }
  entry.runs.push(...glide(around))
  if (state === 'idle') {
    field.removeAttribute('data-mw-state')
    marks.restore()
    fields.delete(field)
  }
}

export interface CharLimitOptions {
  /** The count shows from this many letters left. */
  from?: number
  say?: (left: number) => string
}
/**
 * How full a text field with `maxlength` is: a small ring, the count of letters left when it gets close, a warning
 * tone from 90 %, and one shake when a key is refused. A screen reader hears two moments, not every letter.
 */
export function charLimit(field: HTMLTextAreaElement | HTMLInputElement, counter?: HTMLElement, options: CharLimitOptions = {}): Stop {
  claim(field, 'char-limit')
  const max = field.maxLength
  if (max <= 0)
    return () => {}
  const { from = 20, say = left => left ? `Sisa ${left} huruf` : 'Batas tercapai' } = options
  const own = counter ? [...counter.childNodes] : []
  const box = counter ?? document.createElement('span')
  const known = box.classList.contains('mw-limit')
  box.classList.add('mw-limit')
  if (!counter)
    field.after(box)
  const ring = svgEl('svg', { 'viewBox': '0 0 20 20', 'aria-hidden': 'true' })
  const arc = svgEl('circle', { cx: 10, cy: 10, r: 8, pathLength: 1 })
  ring.append(svgEl('circle', { cx: 10, cy: 10, r: 8 }), arc)
  const left = document.createElement('span')
  left.setAttribute('aria-hidden', 'true')
  const status = spoken('', true)
  box.replaceChildren(left, ring, status)
  let told = ''
  const read = () => {
    const used = field.value.length
    const rest = max - used
    arc.style.strokeDashoffset = String(1 - Math.min(1, used / max))
    left.textContent = rest <= from ? String(rest) : ''
    box.dataset.mwTone = rest <= 0 ? 'full' : used / max >= 0.9 ? 'near' : 'calm'
    const step = rest <= 0 ? 'full' : rest <= from ? 'near' : ''
    if (step !== told) {
      told = step
      status.textContent = step ? say(rest) : ''
    }
  }
  const before = (event: InputEvent) => {
    const picked = (field.selectionEnd ?? 0) - (field.selectionStart ?? 0)
    const more = (event.data ?? event.dataTransfer?.getData('text/plain') ?? '').length || (event.inputType === 'insertLineBreak' ? 1 : 0)
    if (event.inputType.startsWith('insert') && more && field.value.length - picked + more > max)
      refuse(box)
  }
  field.addEventListener('beforeinput', before as EventListener)
  field.addEventListener('input', read)
  field.addEventListener('change', read)
  read()
  return keep(field, 'char-limit', () => {
    field.removeEventListener('beforeinput', before as EventListener)
    field.removeEventListener('input', read)
    field.removeEventListener('change', read)
    delete box.dataset.mwTone
    if (!known)
      box.classList.remove('mw-limit')
    if (counter)
      box.replaceChildren(...own)
    else
      box.remove()
  })
}

export interface AutoGrowOptions {
  minRows?: number
  maxRows?: number
}
/**
 * A textarea as tall as its text, between two heights. The browser sizes it where it can (`field-sizing`), a
 * measurement does elsewhere. The box takes its new height at once, so the caret never lags; what lies below glides.
 * A value written by a script counts from its next `input` event where the browser cannot size it.
 */
export function autoGrow(area: HTMLTextAreaElement, options: AutoGrowOptions = {}): Stop {
  claim(area, 'auto-grow')
  const { minRows = 2, maxRows = 8 } = options
  const own = area.getAttribute('style')
  const native = typeof CSS !== 'undefined' && CSS.supports?.('field-sizing', 'content')
  const style = getComputedStyle(area)
  const px = (value: string) => Number.parseFloat(value) || 0
  const line = px(style.lineHeight) || px(style.fontSize) * 1.5 || 24
  const edge = px(style.paddingTop) + px(style.paddingBottom) + px(style.borderTopWidth) + px(style.borderBottomWidth)
  Object.assign(area.style, { minHeight: `${line * minRows + edge}px`, maxHeight: `${line * maxRows + edge}px`, resize: 'none', overflowY: 'auto' })
  if (native)
    area.style.setProperty('field-sizing', 'content')
  let before: ReturnType<typeof placesOf> | undefined
  let runs: Playing[] = []
  function fit() {
    if (native)
      return
    area.style.height = 'auto'
    area.style.height = `${area.scrollHeight + px(style.borderTopWidth) + px(style.borderBottomWidth)}px`
  }
  const about = () => {
    before = placesOf(neighbours(area))
  }
  const input = () => {
    fit()
    if (before) {
      const moved = glide(before)
      if (moved.length) {
        runs.forEach(run => run.cancel())
        runs = moved
      }
    }
    before = undefined
  }
  area.addEventListener('beforeinput', about)
  area.addEventListener('input', input)
  let width = 0
  const sizes = !native && typeof ResizeObserver === 'function'
    ? new ResizeObserver(([entry]) => {
        if (entry!.contentRect.width !== width) {
          width = entry!.contentRect.width
          fit()
        }
      })
    : undefined
  sizes?.observe(area)
  fit()
  return keep(area, 'auto-grow', () => {
    area.removeEventListener('beforeinput', about)
    area.removeEventListener('input', input)
    sizes?.disconnect()
    runs.forEach(run => run.cancel())
    if (own === null)
      area.removeAttribute('style')
    else
      area.setAttribute('style', own)
  })
}

export interface ClearableOptions {
  label?: string
  onClear?: () => void
}
/**
 * A field that can be emptied with one press or with Escape. The button exists only while there is something to clear,
 * the room for it is always kept, and the focus stays in the field. The field needs a parent of its own.
 */
export function clearable(input: HTMLInputElement, options: ClearableOptions = {}): Stop {
  claim(input, 'clearable')
  const parent = input.parentElement!
  const own = input.getAttribute('style')
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'mw-clear'
  button.setAttribute('aria-label', options.label ?? 'Kosongkan')
  button.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/></svg>'
  const placed = getComputedStyle(parent).position === 'static'
  if (placed)
    parent.style.position = 'relative'
  input.style.paddingInlineEnd = '2.5rem'
  let run: Playing | undefined
  let shown = false
  const read = () => {
    const wanted = input.value !== '' && !input.disabled && !input.readOnly
    if (wanted === shown)
      return
    shown = wanted
    run?.cancel()
    if (wanted) {
      input.after(button)
      run = play(button, { opacity: [0, 1], scale: ['0.6', '1'] }, { spring: 'snap', calm: 'in' })
      return
    }
    const going = run = play(button, { opacity: [1, 0], scale: ['1', '0.7'] }, { duration: 110, ease: 'exit', calm: 'out', fill: 'forwards' })
    void going.finished.then(() => run === going && !shown && button.remove())
  }
  const clear = () => {
    enter(input, '')
    input.focus()
    options.onClear?.()
  }
  const key = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !input.value)
      return
    // The first Escape empties the field; a dialog around it closes with the next.
    event.preventDefault()
    event.stopPropagation()
    clear()
  }
  const reset = () => setTimeout(read)
  const { form } = input
  button.addEventListener('click', clear)
  input.addEventListener('input', read)
  input.addEventListener('change', read)
  input.addEventListener('focus', read)
  input.addEventListener('keydown', key)
  form?.addEventListener('reset', reset)
  read()
  return keep(input, 'clearable', () => {
    input.removeEventListener('input', read)
    input.removeEventListener('change', read)
    input.removeEventListener('focus', read)
    input.removeEventListener('keydown', key)
    form?.removeEventListener('reset', reset)
    run?.cancel()
    button.remove()
    if (placed) {
      parent.style.position = ''
      if (!parent.getAttribute('style'))
        parent.removeAttribute('style')
    }
    if (own === null)
      input.removeAttribute('style')
    else
      input.setAttribute('style', own)
  })
}
