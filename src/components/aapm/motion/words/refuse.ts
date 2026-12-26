import type { Playing } from './play'

import { play } from './play'

/** The small "no" of this library: one short sideways shake. Calm: the thing blinks in once instead. */
export function refuse(el: Element, reach = 4): Playing {
  return play(el, { transform: ['none', `translateX(${-reach}px)`, `translateX(${reach * 0.75}px)`, `translateX(${-reach * 0.5}px)`, 'none'] }, { duration: 260, ease: 'linear', calm: 'in' })
}

/**
 * Writes a value the way a hand would: frameworks that wrap the property (React) hear about it too, and `input` and
 * `change` follow for everybody else.
 */
export function enter(input: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  const set = Object.getOwnPropertyDescriptor(proto, 'value')?.set
  if (set)
    set.call(input, value)
  else
    input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
  input.dispatchEvent(new Event('change', { bubbles: true }))
}
