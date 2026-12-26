/**
 * Dialog from its origin: a native `<dialog>` opens out of the button that asked for it and closes back into it, so
 * it is plain where it came from and where to find it again. The browser does the rest of a modal dialog (focus
 * inside, the page behind inert, Escape); this adds the way there and back.
 */
import type { Playing } from '../play'

import { play } from '../play'
import { poseOf } from './shared'

interface Held { trigger?: Element, run?: Playing, turn: number, off: () => void }

const held = new WeakMap<HTMLDialogElement, Held>()
const CLOSE = 240
/** At rest the cut lies outside the box, so the shadow is uncovered on the way instead of appearing at the end. */
const FULL = { transform: 'none', clipPath: 'inset(-48px round 0px)', opacity: 1 }

/** The dialog as the box of its trigger: one scale for both axes (nothing is squeezed) and a cut to the exact box. */
function small(dialog: HTMLElement, trigger?: Element): Keyframe {
  const own = dialog.getBoundingClientRect()
  const box = trigger?.isConnected ? trigger.getBoundingClientRect() : undefined
  if (!box?.width || !box.height || !own.width || !own.height)
    return { transform: 'scale(0.96)', clipPath: FULL.clipPath, opacity: 0 }
  const scale = Math.min(1, Math.max(0.1, box.width / own.width, box.height / own.height))
  const x = Math.max(0, (own.width - box.width / scale) / 2)
  const y = Math.max(0, (own.height - box.height / scale) / 2)
  const radius = (Number.parseFloat(getComputedStyle(trigger!).borderTopLeftRadius) || 0) / scale
  return {
    transform: `translate(${box.left + box.width / 2 - (own.left + own.width / 2)}px, ${box.top + box.height / 2 - (own.top + own.height / 2)}px) scale(${scale})`,
    clipPath: `inset(${y}px ${x}px round ${radius}px)`,
    opacity: 0,
  }
}

function wire(dialog: HTMLDialogElement): Held {
  const state: Held = { turn: 0, off: () => {} }
  const cancel = (e: Event) => {
    e.preventDefault() // Escape goes back the same way
    void closeTo(dialog)
  }
  const click = (e: MouseEvent) => {
    const target = e.target as Element
    const box = dialog.getBoundingClientRect()
    const onBackdrop = target === dialog && (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
    if (onBackdrop || target.closest('[data-mw-close]'))
      void closeTo(dialog)
  }
  const submit = (e: SubmitEvent) => {
    const form = e.target as HTMLFormElement
    if (form.getAttribute('method')?.toLowerCase() !== 'dialog')
      return
    e.preventDefault()
    dialog.returnValue = (e.submitter as HTMLButtonElement | null)?.value ?? ''
    void closeTo(dialog)
  }
  /** Closed by anything else (`dialog.close()`, a second Escape): nothing of this word stays on it. */
  const closed = () => {
    state.turn++
    state.run?.cancel()
    state.off()
  }
  state.off = () => {
    dialog.removeEventListener('cancel', cancel)
    dialog.removeEventListener('click', click)
    dialog.removeEventListener('submit', submit)
    dialog.removeEventListener('close', closed)
    dialog.removeAttribute('data-mw-closing')
    if (held.get(dialog) === state)
      held.delete(dialog)
  }
  dialog.addEventListener('cancel', cancel)
  dialog.addEventListener('click', click)
  dialog.addEventListener('submit', submit)
  dialog.addEventListener('close', closed)
  held.set(dialog, state)
  return state
}

/**
 * Opens `dialog` as a modal out of the box of `trigger`. From then on Escape, a `[data-mw-close]` button, a
 * `<form method="dialog">` and a press on the backdrop close it back into the trigger, and the focus returns there.
 * Opened while it is still closing, it turns round where it is. Calm mode: it fades in.
 */
export async function openFrom(dialog: HTMLDialogElement, trigger: Element): Promise<void> {
  if (typeof dialog.showModal !== 'function' || !dialog.isConnected)
    return
  const state = held.get(dialog) ?? wire(dialog)
  const seen = state.run ? poseOf(dialog, true) as unknown as Keyframe : undefined
  state.run?.cancel()
  state.trigger = trigger
  dialog.removeAttribute('data-mw-closing')
  const mine = ++state.turn
  if (!dialog.open)
    dialog.showModal()
  const frames = seen ? [seen, FULL] : [small(dialog, trigger), { opacity: 1, offset: 0.25 }, FULL]
  const run = state.run = play(dialog, frames, { spring: 'settle', calm: 'in' })
  await run.finished
  if (state.turn === mine)
    state.run = undefined
}

/**
 * Closes `dialog` back into `trigger` (the one it was opened from, unless another is given) and hands the focus to it.
 * A trigger that has left the page gets a plain fade. Calm mode: it fades out.
 */
export async function closeTo(dialog: HTMLDialogElement, trigger?: Element): Promise<void> {
  if (!dialog.open)
    return
  const state = held.get(dialog) ?? wire(dialog)
  if (dialog.hasAttribute('data-mw-closing') && state.run) {
    await state.run.finished
    return
  }
  const to = trigger ?? state.trigger
  const seen = state.run ? poseOf(dialog, true) as unknown as Keyframe : undefined
  state.run?.cancel()
  const mine = ++state.turn
  dialog.setAttribute('data-mw-closing', '')
  const run = state.run = play(dialog, [seen ?? FULL, { opacity: 1, offset: 0.5 }, small(dialog, to)], { duration: CLOSE, ease: 'exit', calm: 'out', fill: 'forwards' })
  await run.finished
  if (state.turn !== mine)
    return
  state.off()
  dialog.close()
  run.cancel()
  if (to instanceof HTMLElement && to.isConnected)
    to.focus({ preventScroll: true })
}
