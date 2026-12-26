/**
 * Confirm in place: the button that was pressed becomes the question, where it stands. No dialog covers the page and
 * no pointer has to travel: "Yakin hapus?" with a real Ya and a real Batal. Left alone, it turns back into the button.
 */
import type { Playing } from '../play'

import { spoken } from '../aria'
import { DURATION, play } from '../play'
import { boxFrames, claim, glide, keep, neighbours, placesOf } from './shared'

type Stop = () => void

export interface ConfirmInlineOptions {
  /** The question, also read out. */
  question?: string
  /** Text of the button that goes ahead. */
  yes?: string
  /** Text of the button that backs out. */
  no?: string
  /** After this long without an answer the question turns back into the button, in ms. */
  timeout?: number
  /** Class of the Ya button, to use the page's own button style. */
  yesClass?: string
  /** Class of the Batal button. */
  noClass?: string
}

/**
 * The first press on `button` puts the question in its place: the box opens from the box of the button to its own
 * width (a cut, and its neighbours glide; no width is animated) and the focus lands on Batal. Ya calls `onConfirm`.
 * Batal, Escape, the focus leaving and `timeout` bring the button back. The question is read out when it appears.
 */
export function confirmInline(button: HTMLElement, onConfirm: () => unknown, options: ConfirmInlineOptions = {}): Stop {
  const { question = 'Yakin hapus?', yes = 'Ya', no = 'Batal', timeout = 4000, yesClass = 'mw-confirm-yes', noClass = 'mw-confirm-no' } = options
  claim(button, 'confirm-inline')
  const status = spoken('', true)
  let group: HTMLElement | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let runs: Playing[] = []
  let turn = 0
  const stopRuns = () => {
    runs.forEach(run => run.cancel())
    runs = []
  }

  /** Ends a question that is still closing, at once: whatever comes next finds the button in its place. */
  let settle: (() => void) | undefined
  const away = () => typeof document.hasFocus === 'function' && !document.hasFocus()
  /** A press inside the question is under way. Safari gives a pressed button no focus, so the focus seems to leave. */
  let pressed = false
  const press = () => (pressed = true)

  function ask() {
    settle?.()
    if (group || !button.isConnected || button.matches(':disabled, [aria-disabled="true"]'))
      return
    const mine = ++turn
    stopRuns()
    const from = button.getBoundingClientRect()
    const around = placesOf(neighbours(button).filter(el => el !== status))
    const box = group = document.createElement('span')
    box.className = 'mw-confirm'
    box.setAttribute('role', 'group')
    box.setAttribute('aria-label', question)
    const text = document.createElement('span')
    text.textContent = question
    const go = document.createElement('button')
    go.type = 'button'
    go.className = yesClass
    go.dataset.mwYes = ''
    go.textContent = yes
    const back = document.createElement('button')
    back.type = 'button'
    back.className = noClass
    back.dataset.mwNo = ''
    back.textContent = no
    box.append(text, go, back)
    box.addEventListener('click', click)
    box.addEventListener('keydown', keydown)
    box.addEventListener('focusout', focusout)
    box.addEventListener('pointerdown', press)
    pressed = false
    button.setAttribute('data-mw-confirming', '')
    button.after(box)
    // A status that is already in the page when its text changes is the one screen readers announce.
    if (!status.isConnected)
      box.after(status)
    status.textContent = question
    const { small, full } = boxFrames(box, from)
    runs = [
      play(box, [small, full], { spring: 'settle', calm: 'in' }),
      ...[...box.children].map(part => play(part, { opacity: [0, 1] }, { duration: DURATION.base, delay: 60 })),
      ...glide(around),
    ]
    void Promise.all(runs.map(run => run.finished)).then(() => mine === turn && (runs = []))
    back.focus({ preventScroll: true })
    timer = setTimeout(rest, timeout)
  }
  /**
   * Back to the button. `refocus`: the answer came from inside the question, so the focus goes to the button; it
   * goes there too whenever the focus is still inside the question as it closes. `instant`: no way back to watch.
   */
  function rest(refocus = false, instant = false) {
    const box = group
    if (!box)
      return
    clearTimeout(timer)
    group = undefined
    const mine = ++turn
    stopRuns()
    status.textContent = ''
    box.removeEventListener('focusout', focusout)
    const put = () => {
      settle = undefined
      const inside = box.contains(document.activeElement)
      const around = placesOf(neighbours(box).filter(el => el !== button && el !== status))
      box.remove()
      button.removeAttribute('data-mw-confirming')
      if (!button.isConnected)
        return
      if (refocus || inside)
        button.focus({ preventScroll: true })
      runs = [play(button, { opacity: [0, 1] }, { duration: DURATION.exit, calm: 'in' }), ...glide(around)]
    }
    if (instant || !button.isConnected || !box.isConnected) {
      put()
      return
    }
    // The box closes to where the button will stand: measure that place with the button back for a moment.
    box.style.display = 'none'
    button.removeAttribute('data-mw-confirming')
    const to = button.getBoundingClientRect()
    button.setAttribute('data-mw-confirming', '')
    box.style.display = ''
    const { small, full } = boxFrames(box, to)
    box.dataset.mwLeaving = ''
    const leaving = play(box, [full, { ...small, opacity: 0 }], { duration: DURATION.exit, ease: 'exit', calm: 'out', fill: 'forwards' })
    settle = () => {
      put()
      leaving.cancel()
    }
    void leaving.finished.then(() => mine === turn && settle?.())
  }
  function click(e: MouseEvent) {
    const target = e.target as Element
    pressed = false
    if (!group)
      return
    if (target.closest('[data-mw-yes]')) {
      rest(true, true)
      void onConfirm()
    }
    else if (target.closest('[data-mw-no]')) {
      rest(true)
    }
  }
  function keydown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || !group)
      return
    e.preventDefault()
    e.stopPropagation()
    rest(true)
  }
  function focusout(e: FocusEvent) {
    const next = e.relatedTarget as Node | null
    if (next ? !group?.contains(next) : !away() && !pressed)
      rest()
  }

  button.addEventListener('click', ask)
  return keep(button, 'confirm-inline', () => {
    button.removeEventListener('click', ask)
    clearTimeout(timer)
    turn++
    settle?.()
    group?.remove()
    group = undefined
    stopRuns()
    status.remove()
    button.removeAttribute('data-mw-confirming')
  })
}
