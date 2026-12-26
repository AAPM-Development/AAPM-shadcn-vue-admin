import type { Playing } from '../play'

import { spoken } from '../aria'
import { freshId } from '../data/util'
import { play } from '../play'
import { refuse } from '../refuse'
import { claim, glide, keep, neighbours, placesOf } from '../surfaces/shared'
import { marker } from '../wayfinding/shared'

type Stop = () => void

export interface InlineEditOptions {
  /** Name of the field. Default: the element's own `aria-label`, or "Nilai". */
  label?: string
  /** Extra attributes of the field: `inputmode`, `maxlength`, `required`, `pattern`. */
  attributes?: Record<string, string>
  saved?: string
  /** Shown when `onSave` rejects with an error that has no message. */
  failed?: string
}
/**
 * A value on the page that becomes a field where it stands, in the same type, so nothing around it moves. Enter or
 * leaving the field saves, Escape puts the old value back. When `onSave` rejects the field stays open and says why.
 */
export function inlineEdit(el: HTMLElement, onSave: (value: string) => unknown, options: InlineEditOptions = {}): Stop {
  claim(el, 'inline-edit')
  const marks = marker()
  const status = spoken('', true)
  el.after(status)
  const name = options.label ?? el.getAttribute('aria-label') ?? 'Nilai'
  let field: HTMLInputElement | undefined
  let note: HTMLElement | undefined
  let before = ''
  let busy = false
  let over = false
  function rest() {
    marks.set(el, 'role', 'button')
    marks.set(el, 'tabindex', '0')
    marks.set(el, 'aria-label', `${name}: ${el.textContent}. Ubah`)
    marks.set(el, 'data-mw-editing', null)
  }
  function close(value: string, focus: boolean) {
    field = undefined
    note?.remove()
    note = undefined
    el.textContent = value
    rest()
    if (focus)
      el.focus({ preventScroll: true })
  }
  function start() {
    if (field)
      return
    const old = before = el.textContent ?? ''
    const wide = el.getBoundingClientRect().width
    const input = field = document.createElement('input')
    input.value = old
    input.setAttribute('aria-label', name)
    for (const [key, value] of Object.entries(options.attributes ?? {}))
      input.setAttribute(key, value)
    input.style.minWidth = `${Math.ceil(wide) + 2}px`
    for (const mark of ['role', 'tabindex', 'aria-label'])
      marks.set(el, mark, null)
    marks.set(el, 'data-mw-editing', '')
    el.replaceChildren(input)
    input.focus({ preventScroll: true })
    input.select()

    async function save(byKey: boolean) {
      if (busy || field !== input)
        return
      const value = input.value.trim()
      if (value === old.trim()) {
        close(old, byKey)
        return
      }
      if (!input.checkValidity()) {
        say(input.validationMessage)
        return
      }
      busy = true
      input.readOnly = true
      input.setAttribute('aria-busy', 'true')
      try {
        await onSave(value)
        if (over)
          return
        close(value, byKey)
        status.textContent = options.saved ?? 'Disimpan'
        play(el, { backgroundColor: ['color-mix(in oklab, var(--success-fill) 38%, transparent)', 'transparent'] }, { duration: 700, ease: 'linear', calm: 'in' })
      }
      catch (error) {
        if (over)
          return
        input.readOnly = false
        input.removeAttribute('aria-busy')
        say((error instanceof Error && error.message) || options.failed || 'Belum tersimpan, coba lagi')
      }
      finally {
        busy = false
      }
    }
    function say(text: string) {
      if (!note) {
        note = document.createElement('span')
        note.className = 'mw-edit-note'
        note.id = freshId('mw-edit')
        note.setAttribute('role', 'alert')
        el.append(note)
        input.setAttribute('aria-describedby', note.id)
      }
      note.textContent = text
      input.setAttribute('aria-invalid', 'true')
      input.focus({ preventScroll: true })
      refuse(input)
    }
    input.addEventListener('blur', () => void save(false))
    input.addEventListener('keydown', (event) => {
      event.stopPropagation()
      if (event.isComposing)
        return
      if (event.key === 'Enter') {
        event.preventDefault()
        void save(true)
      }
      else if (event.key === 'Escape' && !busy) {
        event.preventDefault()
        close(old, true)
      }
    })
  }
  const press = (event: Event) => !field && !(event.target as Element).closest('a') && start()
  const key = (event: KeyboardEvent) => {
    if (field || event.target !== el || !['Enter', 'F2', ' '].includes(event.key))
      return
    event.preventDefault()
    start()
  }
  const styled = el.hasAttribute('class')
  el.classList.add('mw-edit')
  el.addEventListener('click', press)
  el.addEventListener('keydown', key)
  rest()
  return keep(el, 'inline-edit', () => {
    over = true
    if (field)
      close(before, false)
    el.removeEventListener('click', press)
    el.removeEventListener('keydown', key)
    el.classList.remove('mw-edit')
    if (!styled && !el.classList.length)
      el.removeAttribute('class')
    status.remove()
    marks.restore()
  })
}

export interface RevealOptions {
  onChange?: (open: boolean) => void
}
/**
 * Fields that belong to one answer. They show while `control` is checked, or while its value is one of those in
 * `data-mw-when` (separated by commas) on the region. Closed they are disabled, so they are not posted and not
 * checked, but what was typed in them is still there when they come back.
 */
export function revealFields(control: HTMLInputElement | HTMLSelectElement, region: HTMLElement, options: RevealOptions = {}): Stop {
  claim(region, 'conditional')
  const marks = marker()
  const when = region.dataset.mwWhen?.split(',').map(value => value.trim())
  const isRadio = control instanceof HTMLInputElement && control.type === 'radio'
  let ours: (HTMLInputElement | HTMLButtonElement)[] = []
  let open: boolean | undefined
  let run: Playing | undefined
  const wanted = () => {
    const checks = control instanceof HTMLInputElement && /^(?:checkbox|radio)$/.test(control.type)
    return checks ? control.checked : when ? when.includes(control.value) : control.value !== ''
  }
  function gate(on: boolean) {
    if (on) {
      ours.forEach(field => (field.disabled = false))
      ours = []
      return
    }
    // Those the page itself disabled stay out of it, so that opening does not enable them.
    ours = [...region.querySelectorAll<HTMLInputElement>('input, select, textarea, button, fieldset')].filter(field => !field.disabled)
    ours.forEach(field => (field.disabled = true))
  }
  function set(next: boolean, quiet = false) {
    if (next === open)
      return
    open = next
    marks.set(control, 'aria-expanded', String(next))
    run?.cancel()
    gate(next)
    if (quiet) {
      region.hidden = !next
      return
    }
    options.onChange?.(next)
    if (next) {
      const around = placesOf(neighbours(region))
      region.hidden = false
      run = play(region, { opacity: [0, 1], clipPath: ['inset(0 0 100% 0)', 'inset(0 0 -8px 0)'] }, { calm: 'in' })
      glide(around, { duration: 220 })
      return
    }
    const going = run = play(region, { opacity: [1, 0] }, { duration: 130, ease: 'exit', calm: 'out', fill: 'forwards' })
    void going.finished.then(() => {
      if (run !== going)
        return
      const around = placesOf(neighbours(region))
      region.hidden = true
      going.cancel()
      glide(around, { duration: 200 })
    })
  }
  const change = (event: Event) => {
    const { target } = event
    // A radio does not hear that another one of its group took over.
    if (target === control || (isRadio && target instanceof HTMLInputElement && target.type === 'radio' && target.name === control.name && target.form === control.form))
      set(wanted())
  }
  const reset = (event: Event) => event.target === control.form && setTimeout(() => set(wanted()))
  if (!region.id)
    marks.set(region, 'id', freshId('mw-region'))
  marks.set(control, 'aria-controls', region.id)
  document.addEventListener('change', change)
  document.addEventListener('reset', reset)
  set(wanted(), true)
  return keep(region, 'conditional', () => {
    document.removeEventListener('change', change)
    document.removeEventListener('reset', reset)
    run?.cancel()
    gate(true)
    region.hidden = false
    marks.restore()
  })
}
