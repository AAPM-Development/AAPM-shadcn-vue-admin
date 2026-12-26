import { spoken } from '../aria'
import { DURATION, play, staggerDelay } from '../play'
import { refuse } from '../refuse'
import { claim, glide, keep, placesOf } from '../surfaces/shared'
import { marker } from '../wayfinding/shared'

type Stop = () => void

export interface RatingOptions {
  /** "4 dari 5" */
  say?: (value: number, of: number) => string
}
/**
 * Stars over real radio buttons (`.mw-rating > label > input + svg`), so the arrow keys, the form and a page without
 * script work. The word previews the fill under the pointer, pops the star that was chosen and fills the ones before it
 * in turn. `[data-mw-rating-text]` inside says the value in words.
 */
export function rating(fieldset: HTMLElement, options: RatingOptions = {}): Stop {
  claim(fieldset, 'rating')
  const say = options.say ?? ((value, of) => value ? `${value} dari ${of}` : 'Belum dinilai')
  const marks = marker()
  const text = fieldset.querySelector<HTMLElement>('[data-mw-rating-text]')
  const own = text?.textContent ?? ''
  const stars = () => [...fieldset.querySelectorAll<HTMLElement>('label')].filter(label => label.querySelector('input[type="radio"]'))
  const chosen = () => stars().findIndex(star => star.querySelector('input')!.checked) + 1
  let last = chosen()
  function show(value: number) {
    const all = stars()
    marks.set(fieldset, 'data-mw-value', String(value))
    all.forEach((star, i) => marks.set(star, 'data-mw-on', i < value ? '' : null))
    if (text)
      text.textContent = say(value, all.length)
  }
  const change = () => {
    const value = chosen()
    show(value)
    stars().slice(0, value).forEach((star, i) => {
      const picture = star.querySelector('svg') ?? star
      if (i === value - 1)
        play(picture, { transform: ['scale(0.7)', 'none'] }, { spring: 'pop', delay: Math.min(120, i * 30) })
      else if (i >= last)
        play(picture, { opacity: [0.35, 1] }, { duration: DURATION.exit, delay: Math.min(120, i * 30) })
    })
    last = value
  }
  const over = (event: PointerEvent) => {
    const at = stars().findIndex(star => star.contains(event.target as Node))
    if (event.pointerType !== 'touch' && at >= 0)
      show(at + 1)
  }
  const leave = () => show(chosen())
  const reset = () => setTimeout(() => {
    last = chosen()
    show(last)
  })
  const form = fieldset.closest('form')
  fieldset.addEventListener('change', change)
  fieldset.addEventListener('pointerover', over)
  fieldset.addEventListener('pointerleave', leave)
  form?.addEventListener('reset', reset)
  show(last)
  return keep(fieldset, 'rating', () => {
    fieldset.removeEventListener('change', change)
    fieldset.removeEventListener('pointerover', over)
    fieldset.removeEventListener('pointerleave', leave)
    form?.removeEventListener('reset', reset)
    if (text)
      text.textContent = own
    marks.restore()
  })
}

/**
 * One checkbox for many. It is checked, mixed or empty as the boxes are, and pressing it sets them all at once: the
 * values change and tell `change` immediately, only the drawing of the checks runs down the list.
 */
export function selectAll(master: HTMLInputElement, boxes: HTMLInputElement[] | (() => HTMLInputElement[])): Stop {
  claim(master, 'check-mixed')
  const all = () => (typeof boxes === 'function' ? boxes() : boxes).filter(box => !box.disabled)
  let busy = false
  const sync = () => {
    if (busy)
      return
    const list = all()
    const on = list.filter(box => box.checked).length
    master.checked = on > 0 && on === list.length
    master.indeterminate = on > 0 && on < list.length
  }
  const press = () => {
    const list = all()
    const on = master.checked
    busy = true
    list.forEach((box, i) => {
      if (box.checked === on)
        return
      box.style.setProperty('--mw-check-delay', `${Math.round(staggerDelay(i, list.length))}ms`)
      box.checked = on
      box.dispatchEvent(new Event('input', { bubbles: true }))
      box.dispatchEvent(new Event('change', { bubbles: true }))
    })
    busy = false
    sync()
    setTimeout(() => list.forEach(box => box.style.removeProperty('--mw-check-delay')), 500)
  }
  const change = (event: Event) => event.target !== master && all().includes(event.target as HTMLInputElement) && sync()
  master.addEventListener('change', press)
  document.addEventListener('change', change)
  sync()
  return keep(master, 'check-mixed', () => {
    master.removeEventListener('change', press)
    document.removeEventListener('change', change)
    master.indeterminate = false
  })
}

export interface TagInputOptions {
  /** Tags that are there from the start. */
  tags?: string[]
  onChange?: (tags: string[]) => void
  /** Name of a tag's button, and what is announced. */
  remove?: (tag: string) => string
  say?: (what: 'added' | 'removed' | 'double' | 'marked', tag: string) => string
}
const SAY = {
  added: (tag: string) => `${tag} ditambahkan`,
  removed: (tag: string) => `${tag} dihapus`,
  double: (tag: string) => `${tag} sudah ada`,
  marked: (tag: string) => `Tekan Backspace lagi untuk menghapus ${tag}`,
}
/**
 * A field that turns what is typed into tags. Enter or a comma adds one, a pasted list adds several, Backspace in the
 * empty field marks the last tag and a second one removes it. A tag that is already there shakes instead of doubling.
 * With `data-name` on the root every tag carries a hidden input, so a plain form posts them.
 */
export function tagInput(root: HTMLElement, options: TagInputOptions = {}): Stop {
  claim(root, 'tag-input')
  const field = root.querySelector('input:not([type="hidden"])') as HTMLInputElement | null
  if (!field)
    return () => {}
  const say = options.say ?? ((what, tag) => SAY[what](tag))
  const status = spoken('', true)
  root.append(status)
  const chips = new Map<string, HTMLElement>()
  let marked: string | undefined
  const tell = () => options.onChange?.([...chips.keys()])
  const around = () => placesOf([...chips.values(), field])
  function mark(tag?: string) {
    if (marked)
      chips.get(marked)?.removeAttribute('data-mw-marked')
    marked = tag
    if (tag) {
      chips.get(tag)!.setAttribute('data-mw-marked', '')
      status.textContent = say('marked', tag)
    }
  }
  function add(raw: string, quiet = false) {
    const tag = raw.trim().replace(/\s+/g, ' ')
    if (!tag)
      return
    const same = [...chips.keys()].find(one => one.toLowerCase() === tag.toLowerCase())
    if (same) {
      refuse(chips.get(same)!)
      status.textContent = say('double', same)
      return
    }
    const seen = around()
    const chip = document.createElement('span')
    chip.className = 'mw-tag'
    const name = document.createElement('span')
    name.textContent = tag
    const close = document.createElement('button')
    close.type = 'button'
    close.setAttribute('aria-label', options.remove?.(tag) ?? `Hapus ${tag}`)
    close.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3l-6 6"/></svg>'
    close.addEventListener('click', () => take(tag, true))
    chip.append(name, close)
    if (root.dataset.name) {
      const post = document.createElement('input')
      post.type = 'hidden'
      post.name = root.dataset.name
      post.value = tag
      chip.append(post)
    }
    field!.before(chip)
    chips.set(tag, chip)
    if (quiet)
      return
    glide(seen)
    play(chip, { opacity: [0, 1], transform: ['scale(0.8)', 'none'] }, { spring: 'snap', calm: 'in' })
    status.textContent = say('added', tag)
    tell()
  }
  function take(tag: string, byButton = false) {
    const chip = chips.get(tag)
    if (!chip)
      return
    if (marked === tag)
      marked = undefined
    const next = [...chips.keys()][[...chips.keys()].indexOf(tag) + 1]
    chips.delete(tag)
    if (byButton)
      (next ? chips.get(next)!.querySelector('button')! : field!).focus()
    chip.inert = true
    chip.querySelector('input')?.remove()
    void play(chip, { opacity: [1, 0], transform: ['none', 'scale(0.85)'] }, { duration: DURATION.exit, ease: 'exit', calm: 'out', fill: 'forwards' }).finished.then(() => {
      const seen = around()
      chip.remove()
      glide(seen)
    })
    status.textContent = say('removed', tag)
    tell()
  }
  const key = (event: KeyboardEvent) => {
    // Enter that only finishes a word in an input method is not ours.
    if (event.isComposing)
      return
    if ((event.key === 'Enter' && field.value.trim()) || event.key === ',') {
      event.preventDefault()
      add(field.value)
      field.value = ''
    }
    else if (event.key === 'Backspace' && !field.value && chips.size) {
      event.preventDefault()
      if (event.repeat)
        return
      const last = [...chips.keys()].at(-1)!
      if (marked === last)
        take(last)
      else
        mark(last)
      return
    }
    if (marked)
      mark()
  }
  // Phones do not always send a key for the comma, and a paste may hold several.
  const input = () => {
    if (!/[,\n]/.test(field.value))
      return
    const parts = field.value.split(/[,\n]/)
    field.value = parts.pop()!.trimStart()
    parts.forEach(part => add(part))
  }
  const blur = () => mark()
  const press = (event: MouseEvent) => event.target === root && field.focus()
  field.addEventListener('keydown', key)
  field.addEventListener('input', input)
  field.addEventListener('blur', blur)
  root.addEventListener('click', press)
  options.tags?.forEach(tag => add(tag, true))
  return keep(root, 'tag-input', () => {
    field.removeEventListener('keydown', key)
    field.removeEventListener('input', input)
    field.removeEventListener('blur', blur)
    root.removeEventListener('click', press)
    chips.forEach(chip => chip.remove())
    chips.clear()
    status.remove()
  })
}
