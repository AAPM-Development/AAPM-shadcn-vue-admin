import type { Playing } from '../play'

import { freshId, svgEl } from '../data/util'
import { DURATION, isCalm, play } from '../play'
import { refuse } from '../refuse'
import { claim, glide, keep, neighbours, placesOf } from '../surfaces/shared'
import { marker } from '../wayfinding/shared'

type Stop = () => void

export interface UploadRowOptions {
  /** Shows "Coba lagi" after a failure. */
  onRetry?: () => void
  labels?: { retry?: string, done?: string }
}
/**
 * One file on its way. The row holds `[data-mw-name]` with its name; the word adds the bar, the percentage, and in the
 * end a check that draws or the reason with a way to try again. Progress that runs backwards is ignored.
 */
export function uploadRow(row: HTMLElement, options: UploadRowOptions = {}): { progress: (share: number) => void, done: () => void, fail: (message: string) => void, stop: Stop } {
  claim(row, 'upload-row')
  const name = row.querySelector('[data-mw-name]')?.textContent?.trim() ?? ''
  const state = document.createElement('span')
  state.className = 'mw-upload-state'
  const track = document.createElement('span')
  track.className = 'mw-upload-track'
  const bar = document.createElement('span')
  track.append(bar)
  for (const [key, value] of Object.entries({ 'role': 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-label': name }))
    track.setAttribute(key, value)
  const note = document.createElement('span')
  note.className = 'mw-upload-note'
  note.setAttribute('role', 'status')
  row.append(state, track, note)
  let share = 0
  function show(next: number) {
    share = next
    const percent = Math.round(share * 100)
    bar.style.transform = `scaleX(${share})`
    track.setAttribute('aria-valuenow', String(percent))
    state.textContent = `${percent}%`
  }
  function to(what: 'busy' | 'done' | 'failed') {
    row.dataset.mwUpload = what
  }
  function retry() {
    note.replaceChildren()
    track.hidden = false
    show(0)
    to('busy')
    options.onRetry?.()
  }
  show(0)
  to('busy')
  return {
    progress(next) {
      if (row.dataset.mwUpload === 'busy' && next > share)
        show(Math.min(1, next))
    },
    done() {
      if (row.dataset.mwUpload !== 'busy')
        return
      show(1)
      to('done')
      const svg = svgEl('svg', { 'viewBox': '0 0 20 20', 'aria-hidden': 'true' })
      const line = svgEl('path', { d: 'M4.5 10.5L8.5 14.5L15.5 6', pathLength: 1 })
      svg.append(line)
      state.replaceChildren(svg)
      play(line, { strokeDasharray: ['1 1', '1 1'], strokeDashoffset: [1, 0] }, { duration: 260, calm: 'in' })
      note.textContent = options.labels?.done ?? 'Terunggah'
      void play(track, { opacity: [1, 0] }, { duration: DURATION.exit, ease: 'linear', delay: isCalm() ? 0 : 160, calm: 'out' }).finished.then(() => row.dataset.mwUpload === 'done' && (track.hidden = true))
    },
    fail(message) {
      if (row.dataset.mwUpload !== 'busy')
        return
      to('failed')
      state.textContent = ''
      track.hidden = true
      note.textContent = message
      if (options.onRetry) {
        const again = document.createElement('button')
        again.type = 'button'
        again.textContent = options.labels?.retry ?? 'Coba lagi'
        again.setAttribute('aria-label', `${again.textContent} ${name}`.trim())
        again.addEventListener('click', retry)
        note.append(' ', again)
      }
      play(note, { opacity: [0, 1], transform: ['translateY(-3px)', 'none'] }, { calm: 'in' })
    },
    stop: keep(row, 'upload-row', () => {
      state.remove()
      track.remove()
      note.remove()
      delete row.dataset.mwUpload
    }),
  }
}

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
export interface FirstErrorOptions {
  /** Height of a header that covers the top of the page, in px. */
  offset?: number
  /** Heading of the summary: "2 kolom perlu diperbaiki" */
  title?: (count: number) => string
}
/**
 * A refused form says what is wrong. The browser's bubbles make way for a message below each field (the browser's own
 * words, or `data-error`), `[data-mw-errors]` lists them as links, and the first field is scrolled to and focused, its
 * ring pulsing once. A message leaves the moment its field is right.
 */
export function firstError(form: HTMLFormElement, options: FirstErrorOptions = {}): Stop {
  claim(form, 'first-error')
  const { offset = 0, title = count => `${count} kolom perlu diperbaiki` } = options
  const marks = marker()
  const notes = new Map<Field, HTMLElement>()
  const list = form.querySelector<HTMLElement>('[data-mw-errors]')
  let pulse: Playing | undefined
  const labelOf = (field: Field) => field.labels?.[0]?.textContent?.trim() || field.getAttribute('aria-label') || field.name
  const wrong = () => ([...form.elements] as Field[]).filter((field, i, all) => field.willValidate && !field.validity.valid && (field.type !== 'radio' || all.findIndex(one => one.name === field.name) === i))
  const textOf = (field: Field) => field.dataset.error ?? field.validationMessage

  function tell(field: Field) {
    let note = notes.get(field)
    if (!note) {
      note = document.createElement('p')
      note.className = 'mw-error-note'
      note.id = freshId('mw-error')
      const box = field.type === 'radio' || field.type === 'checkbox' ? field.closest('fieldset, label') ?? field : field
      box.after(note)
      notes.set(field, note)
      const known = field.getAttribute('aria-describedby')
      marks.set(field, 'aria-describedby', known ? `${known} ${note.id}` : note.id)
      marks.set(field, 'aria-invalid', 'true')
      play(note, { opacity: [0, 1], transform: ['translateY(-4px)', 'none'] }, { calm: 'in' })
    }
    note.textContent = textOf(field)
  }
  function drop(field: Field) {
    const note = notes.get(field)
    if (!note)
      return
    notes.delete(field)
    marks.set(field, 'aria-invalid', null)
    marks.set(field, 'aria-describedby', field.getAttribute('aria-describedby')?.replace(note.id, '').trim() || null)
    const seen = placesOf(neighbours(note))
    note.remove()
    glide(seen)
  }
  function go(field: Field) {
    const box = field.getBoundingClientRect()
    if (box.top < offset + 8 || box.bottom > window.innerHeight - 8) {
      const was = field.style.scrollMarginTop
      field.style.scrollMarginTop = `${offset + 48}px`
      field.scrollIntoView?.({ block: box.top < offset + 8 ? 'start' : 'center', behavior: isCalm() ? 'auto' : 'smooth' })
      field.style.scrollMarginTop = was
    }
    field.focus({ preventScroll: true })
    pulse?.cancel()
    pulse = play(field, { boxShadow: ['0 0 0 0 color-mix(in oklab, var(--danger) 55%, transparent)', '0 0 0 9px transparent'] }, { duration: 420, delay: 120 })
  }
  function summary() {
    if (!list)
      return
    if (!notes.size) {
      list.hidden = true
      list.replaceChildren()
      return
    }
    const head = document.createElement('p')
    head.textContent = title(notes.size)
    const all = document.createElement('ul')
    for (const field of notes.keys()) {
      const item = document.createElement('li')
      const link = document.createElement('a')
      if (!field.id)
        marks.set(field, 'id', freshId('mw-field'))
      link.href = `#${field.id}`
      link.textContent = `${labelOf(field)}: ${textOf(field)}`
      link.addEventListener('click', (event) => {
        event.preventDefault()
        go(field)
      })
      item.append(link)
      all.append(item)
    }
    list.replaceChildren(head, all)
    if (list.hidden) {
      const seen = placesOf(neighbours(list))
      list.hidden = false
      play(list, { opacity: [0, 1], clipPath: ['inset(0 0 100% 0)', 'inset(0)'] }, { calm: 'in' })
      glide(seen)
    }
  }
  const submit = (event: SubmitEvent) => {
    if ((event.submitter as HTMLButtonElement | null)?.formNoValidate)
      return
    const bad = wrong()
    for (const field of [...notes.keys()]) {
      if (!bad.includes(field))
        drop(field)
    }
    if (!bad.length) {
      summary()
      return
    }
    event.preventDefault()
    event.stopImmediatePropagation()
    bad.forEach(tell)
    summary()
    go(bad[0]!)
  }
  const input = () => {
    const before = notes.size
    for (const field of [...notes.keys()]) {
      if (field.validity.valid)
        drop(field)
      else
        notes.get(field)!.textContent = textOf(field)
    }
    if (notes.size !== before)
      summary()
  }
  const reset = () => {
    [...notes.keys()].forEach(drop)
    summary()
  }
  const { noValidate } = form
  const away = list?.hidden ?? true
  form.noValidate = true
  if (list) {
    marks.set(list, 'role', 'group')
    list.hidden = true
  }
  form.addEventListener('submit', submit, true)
  form.addEventListener('input', input)
  form.addEventListener('change', input)
  form.addEventListener('reset', reset)
  return keep(form, 'first-error', () => {
    form.removeEventListener('submit', submit, true)
    form.removeEventListener('input', input)
    form.removeEventListener('change', input)
    form.removeEventListener('reset', reset)
    form.noValidate = noValidate
    pulse?.cancel()
    notes.forEach(note => note.remove())
    notes.clear()
    list?.replaceChildren()
    if (list)
      list.hidden = away
    marks.restore()
  })
}

export interface AutosaveOptions {
  /** Quiet time after the last change, in ms. */
  wait?: number
  locale?: string
  labels?: { saving?: string, saved?: (time: string) => string, failed?: string, retry?: string }
}
/**
 * A form that saves itself: a moment after the last change, at once when the focus leaves it or the tab is hidden.
 * Never two saves at a time; a change made during one is saved after it. `[data-mw-autosave]` says how it stands. The
 * browser asks before leaving only while something is not saved.
 */
export function autosave(form: HTMLFormElement, save: (data: FormData) => Promise<unknown>, options: AutosaveOptions = {}): { stop: Stop, flush: () => Promise<void> } {
  claim(form, 'autosave')
  const { wait = 800, locale = 'id-ID' } = options
  const labels = { saving: 'Menyimpan…', saved: (time: string) => `Tersimpan ${time}`, failed: 'Gagal menyimpan', retry: 'Coba lagi', ...options.labels }
  const status = form.querySelector<HTMLElement>('[data-mw-autosave]')
  const marks = marker()
  const own = status ? [...status.childNodes] : []
  let timer: ReturnType<typeof setTimeout> | undefined
  let running: Promise<void> | undefined
  let dirty = false
  let over = false
  function tell(state: 'saving' | 'saved' | 'failed') {
    if (!status || over)
      return
    const changed = status.dataset.mwState !== state
    status.dataset.mwState = state
    status.textContent = state === 'saved' ? labels.saved(new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(new Date())) : labels[state]
    if (state === 'failed') {
      const again = document.createElement('button')
      again.type = 'button'
      again.textContent = labels.retry
      again.addEventListener('click', () => void flush())
      status.append(' ', again)
    }
    if (changed)
      play(status, { opacity: [0, 1] }, { duration: DURATION.exit, calm: 'in' })
  }
  async function work() {
    let slow: ReturnType<typeof setTimeout> | undefined
    try {
      while (dirty) {
        if (over)
          return
        dirty = false
        // A save that is over before anyone can read about it only says that it is done.
        slow ??= setTimeout(tell, 200, 'saving')
        await save(new FormData(form))
      }
      clearTimeout(slow)
      tell('saved')
    }
    catch {
      clearTimeout(slow)
      dirty = true
      tell('failed')
    }
  }
  function flush(): Promise<void> {
    clearTimeout(timer)
    if (!running && dirty)
      running = work().finally(() => (running = undefined))
    return running ?? Promise.resolve()
  }
  const change = () => {
    dirty = true
    clearTimeout(timer)
    timer = setTimeout(() => void flush(), wait)
  }
  const out = (event: FocusEvent) => !(event.relatedTarget instanceof Node && form.contains(event.relatedTarget)) && void flush()
  const hidden = () => document.visibilityState === 'hidden' && void flush()
  const leave = (event: BeforeUnloadEvent) => (dirty || running) && event.preventDefault()
  if (status)
    marks.set(status, 'role', 'status')
  form.addEventListener('input', change)
  form.addEventListener('change', change)
  form.addEventListener('focusout', out)
  document.addEventListener('visibilitychange', hidden)
  window.addEventListener('beforeunload', leave)
  return {
    flush,
    stop: keep(form, 'autosave', () => {
      over = true
      clearTimeout(timer)
      form.removeEventListener('input', change)
      form.removeEventListener('change', change)
      form.removeEventListener('focusout', out)
      document.removeEventListener('visibilitychange', hidden)
      window.removeEventListener('beforeunload', leave)
      if (status) {
        delete status.dataset.mwState
        status.replaceChildren(...own)
      }
      marks.restore()
    }),
  }
}

export interface UnsavedBarOptions {
  onChange?: (dirty: boolean) => void
}
/**
 * A bar that is there only while the form differs from how it started. Typing a value back puts it away again.
 * `[data-mw-undo]` in the bar brings the old values back; the save button is the page's own and calls `markSaved()`.
 * `guard()` before leaving says whether that is safe, and shakes the bar when it is not.
 */
export function unsavedBar(form: HTMLFormElement, bar: HTMLElement, options: UnsavedBarOptions = {}): { stop: Stop, markSaved: () => void, guard: () => boolean } {
  claim(form, 'unsaved-bar')
  const marks = marker()
  interface Kept { field: Field, value: string, checked: boolean, picked: boolean[] }
  let base: Kept[] = []
  let dirty = false
  let run: Playing | undefined
  const fields = () => ([...form.elements] as Field[]).filter(field => 'value' in field && !/^(?:BUTTON|OUTPUT|FIELDSET|OBJECT)$/.test(field.tagName) && !/^(?:file|submit|button|reset|image)$/.test(field.type))
  const photo = (): Kept[] => fields().map(field => ({ field, value: field.value, checked: field instanceof HTMLInputElement && field.checked, picked: field instanceof HTMLSelectElement ? [...field.options].map(option => option.selected) : [] }))
  const text = (kept: Kept[]) => JSON.stringify(kept.map(({ field, value, checked, picked }) => [field.name, value, checked, picked]))
  function show(on: boolean) {
    if (on === dirty)
      return
    dirty = on
    options.onChange?.(on)
    run?.cancel()
    marks.set(bar, 'inert', on ? null : '')
    if (on) {
      marks.set(bar, 'data-mw-away', null)
      run = play(bar, { opacity: [0, 1], transform: ['translateY(100%)', 'none'] }, { spring: 'settle', calm: 'in' })
      return
    }
    const going = run = play(bar, { opacity: [1, 0], transform: ['none', 'translateY(60%)'] }, { duration: DURATION.exit, ease: 'exit', calm: 'out', fill: 'forwards' })
    void going.finished.then(() => {
      if (run !== going)
        return
      marks.set(bar, 'data-mw-away', '')
      going.cancel()
    })
  }
  const read = () => show(text(photo()) !== text(base))
  const undo = () => {
    // Back through real events, so a framework bound to the fields follows.
    for (const { field, value, checked, picked } of base) {
      if (!field.isConnected)
        continue
      if (field instanceof HTMLSelectElement)
        [...field.options].forEach((option, i) => (option.selected = picked[i] ?? false))
      else if (field instanceof HTMLInputElement && /^(?:checkbox|radio)$/.test(field.type))
        field.checked = checked
      else if (field.value !== value)
        field.value = value
      else
        continue
      field.dispatchEvent(new Event('input', { bubbles: true }))
      field.dispatchEvent(new Event('change', { bubbles: true }))
    }
    read()
    fields()[0]?.focus({ preventScroll: true })
  }
  const press = (event: Event) => (event.target as Element).closest('[data-mw-undo]') && undo()
  const reset = () => setTimeout(read)
  base = photo()
  marks.set(bar, 'inert', '')
  marks.set(bar, 'data-mw-away', '')
  marks.set(bar, 'role', 'region')
  if (!bar.hasAttribute('aria-label'))
    marks.set(bar, 'aria-label', 'Perubahan belum disimpan')
  form.addEventListener('input', read)
  form.addEventListener('change', read)
  form.addEventListener('reset', reset)
  bar.addEventListener('click', press)
  return {
    markSaved() {
      base = photo()
      show(false)
    },
    guard() {
      if (dirty) {
        run?.finish()
        refuse(bar, 6)
      }
      return !dirty
    },
    stop: keep(form, 'unsaved-bar', () => {
      form.removeEventListener('input', read)
      form.removeEventListener('change', read)
      form.removeEventListener('reset', reset)
      bar.removeEventListener('click', press)
      run?.cancel()
      run = undefined
      marks.restore()
    }),
  }
}
