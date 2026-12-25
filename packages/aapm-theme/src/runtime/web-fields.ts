/**
 * Number and date fields for pages without Vue. The page shows `Rp 1.000.000,00` and `23/12/2026`; the form sends `1000000` and
 * `2026-12-23`, whichever way it is sent (a normal submit, FormData, a serializer).
 */
import type { NumberFieldOptions, NumberFieldView, NumberKind } from '../../../../src/lib/number-field'

import { readDate, showDate, typeDate } from '../../../../src/lib/date-field'
import { editNumber, leaveNumber, numberFieldOptions, plainNumber, showNumber } from '../../../../src/lib/number-field'

export const FIELDS = 'input[data-aapm-number], input[data-aapm-date]'

/** The value of a field changed; `detail.value` is what the form sends. */
function announce(field: Element, value: string) {
  field.dispatchEvent(new CustomEvent('aapm-change', { bubbles: true, composed: true, detail: { value } }))
}

interface Field { show: () => void, sync: () => void }
const fields = new WeakMap<Element, Field>()

/* ---------- Numbers ---------- */

function upgradeNumber(input: HTMLInputElement) {
  const { aapmNumber: kind, aapmDigits: digits } = input.dataset
  const options: NumberFieldOptions = numberFieldOptions((kind || 'quantity') as NumberKind, digits ? Number(digits) : undefined, input.hasAttribute('data-aapm-negative'))
  let view: NumberFieldView = { text: '', caret: 0 }

  // The name goes to a hidden twin that holds the plain figure.
  const sent = document.createElement('input')
  sent.type = 'hidden'
  sent.name = input.name
  input.removeAttribute('name')
  input.after(sent)
  if (input.type !== 'text')
    input.type = 'text' // type="number" refuses "1.000,00"
  input.inputMode = options.digits > 0 ? 'decimal' : 'numeric'
  input.autocomplete = 'off'

  const sync = () => {
    const value = plainNumber(view.text)
    const changed = sent.value !== value
    sent.value = value
    sent.disabled = input.disabled || !sent.name
    if (input.hasAttribute('form'))
      sent.setAttribute('form', input.getAttribute('form')!)
    return changed
  }
  const write = (next: NumberFieldView) => {
    view = next
    if (input.value !== next.text)
      input.value = next.text
    if (sync())
      announce(input, sent.value)
  }
  /** type="number" checked `min` and `max` by itself; a text field has to be told. */
  const limit = () => {
    const value = Number(sent.value)
    const given = sent.value !== ''
    const low = given && input.min !== '' && value < Number(input.min)
    const high = given && input.max !== '' && value > Number(input.max)
    input.setCustomValidity(low ? `Paling sedikit ${showNumber(input.min, options)}.` : high ? `Paling banyak ${showNumber(input.max, options)}.` : '')
  }
  /** Reads what the page or a script put in the field: a plain figure. */
  const show = () => {
    const text = showNumber(input.value, options)
    view = { text, caret: text.length }
    input.value = text
    sync()
    limit()
  }

  let backward = true
  input.addEventListener('beforeinput', event => (backward = !(event as InputEvent).inputType?.includes('Forward')))
  input.addEventListener('input', () => {
    const next = editNumber(view, input.value, input.selectionStart ?? input.value.length, options, backward)
    write(next)
    input.setSelectionRange(next.caret, next.caret)
  })
  for (const type of ['keyup', 'click']) {
    input.addEventListener(type, () => {
      if (input.value === view.text)
        view = { ...view, caret: input.selectionStart ?? view.caret }
    })
  }
  const leave = () => {
    const text = leaveNumber(view.text, options)
    write({ text, caret: text.length })
    limit()
  }
  input.addEventListener('blur', leave)
  input.addEventListener('keydown', event => event.key === 'Enter' && leave())
  input.addEventListener('change', () => {
    if (input.value !== view.text) { // a script wrote the value and says so
      show()
      announce(input, sent.value)
    }
  })
  show()
  fields.set(input, { show, sync })
}

/* ---------- Dates ---------- */

const UNKNOWN = 'Tanggal tidak dikenal. Contoh: 23/12/2026.'

/** The native date field keeps the value, the limits and the calendar; in front of it stands a field that reads day first. */
function upgradeDate(native: HTMLInputElement) {
  const frame = document.createElement('span')
  frame.className = 'aapm-web-date'
  const text = document.createElement('input')
  text.type = 'text'
  text.inputMode = 'numeric'
  text.autocomplete = 'off'
  text.placeholder = 'hh/bb/tttt'
  for (const name of ['id', 'class', 'aria-describedby', 'aria-invalid', 'aria-label', 'aria-labelledby']) {
    const value = native.getAttribute(name)
    if (value !== null)
      text.setAttribute(name, value)
    if (name !== 'class')
      native.removeAttribute(name)
  }
  const open = document.createElement('button')
  open.type = 'button'
  open.setAttribute('aria-label', 'Pilih tanggal')
  native.className = 'aapm-web-date-native'
  native.tabIndex = -1
  native.setAttribute('aria-hidden', 'true')
  native.replaceWith(frame)
  frame.append(text, native, open)

  const sync = () => {
    text.disabled = open.disabled = native.disabled
    text.readOnly = native.readOnly
  }
  const show = () => {
    text.value = showDate(native.value)
    text.setCustomValidity('')
    sync()
  }
  const outside = (iso: string) => Boolean((native.min && iso < native.min) || (native.max && iso > native.max))
  const put = (iso: string) => {
    if (native.value === iso)
      return
    native.value = iso
    native.dispatchEvent(new Event('input', { bubbles: true })) // for wire:model, x-model and other listeners
    announce(native, iso)
  }

  let erasing = false
  text.addEventListener('beforeinput', event => (erasing = Boolean((event as InputEvent).inputType?.startsWith('delete'))))
  text.addEventListener('input', () => {
    const typed = typeDate(text.value, text.selectionStart === text.value.length, erasing)
    if (typed !== text.value)
      text.value = typed
    const iso = /\d{4}$/.test(typed) ? readDate(typed) : null
    if (iso && !outside(iso))
      put(iso)
  })
  const leave = () => {
    const iso = readDate(text.value)
    const wrong = text.value.trim() !== '' && (!iso || outside(iso))
    const limits = [native.min && `mulai ${showDate(native.min)}`, native.max && `sampai ${showDate(native.max)}`].filter(Boolean).join(' ')
    text.setCustomValidity(!wrong ? '' : iso ? `Pilih tanggal ${limits}.` : UNKNOWN)
    text.toggleAttribute('data-aapm-wrong', wrong)
    put(wrong || !iso ? '' : iso)
    if (!wrong)
      text.value = showDate(iso)
  }
  text.addEventListener('blur', leave)
  text.addEventListener('keydown', event => event.key === 'Enter' && leave())
  native.addEventListener('change', () => {
    show()
    announce(native, native.value)
  })
  open.addEventListener('click', () => {
    try {
      native.showPicker()
    }
    catch {
      text.focus() // no picker here: typing always works
    }
  })
  show()
  fields.set(native, { show, sync })
}

export function upgradeField(field: Element) {
  if (!(field instanceof HTMLInputElement) || fields.has(field))
    return
  if (field.hasAttribute('data-aapm-number')) {
    if (field.getAttributeNames().some(name => /^(?:wire:|x-)model/.test(name)))
      console.error('AAPM: wire:model and x-model read this field as it is shown ("1.000.000,00"). Take the plain figure from the aapm-change event instead; see Livewire in the README of @aapm/theme.', field)
    upgradeNumber(field)
  }
  else if (field.hasAttribute('data-aapm-date')) {
    upgradeDate(field)
  }
}

/** `disabled` changed from outside: the twin follows. */
export const syncField = (field: Element) => fields.get(field)?.sync()

/** A form went back to its first values, which stand in the page as plain figures. */
export function resetFields(form: HTMLFormElement) {
  for (const field of form.elements)
    fields.get(field)?.show()
}
