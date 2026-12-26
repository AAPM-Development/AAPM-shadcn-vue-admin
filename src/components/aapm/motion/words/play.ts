/**
 * The one door to element.animate(). Every word goes through it, so three rules hold everywhere:
 * the exit is shorter than the entrance, a stagger never costs more than its cap, and reduced motion
 * swaps travel for a short fade instead of removing the feedback.
 */
import type { SpringName } from './spring'

import spec from '../../../../../packages/aapm-theme/src/motion-words/motion.json'
import { springEase } from './spring'

export const DURATION = spec.duration
const bezier = (p: number[]) => `cubic-bezier(${p.join(', ')})`
export const EASE = {
  out: bezier(spec.easing.out),
  emphasis: bezier(spec.easing.emphasis),
  through: bezier(spec.easing.through),
  exit: bezier(spec.easing.exit),
} as const

/** Reduced by the system, or switched off by the page (`<html data-aapm-animation="off">`, as in the ERP). */
export function isCalm(): boolean {
  if (typeof document === 'undefined')
    return true
  return document.documentElement.dataset.aapmAnimation === 'off'
    || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)
}

export interface PlayOptions {
  spring?: SpringName
  duration?: number
  ease?: keyof typeof EASE | (string & {})
  delay?: number
  /** What reduced motion shows instead: a fade in, a fade out, or nothing. Default: `none`. */
  calm?: 'in' | 'out' | 'none'
  fill?: FillMode
  composite?: CompositeOperation
}

const DONE = { finished: Promise.resolve(), cancel() {}, finish() {} } as const
export type Playing = Pick<Animation, 'cancel' | 'finish'> & { finished: Promise<unknown> }

export function play(el: Element, frames: Keyframe[] | PropertyIndexedKeyframes, options: PlayOptions = {}): Playing {
  if (typeof el.animate !== 'function')
    return DONE
  const calm = isCalm()
  if (calm && (options.calm ?? 'none') === 'none')
    return DONE
  const timing = options.spring ? springEase(options.spring) : { duration: options.duration ?? DURATION.enter, easing: EASE[options.ease as keyof typeof EASE] ?? options.ease ?? EASE.out }
  const run = calm
    ? el.animate({ opacity: options.calm === 'in' ? [0, 1] : [1, 0] }, { duration: DURATION.reduced, easing: 'linear', fill: options.fill ?? 'backwards' })
    : el.animate(frames, { ...timing, delay: options.delay ?? 0, fill: options.fill ?? 'backwards', composite: options.composite })
  // A cancelled animation rejects `finished`; for callers that is simply "over".
  return { cancel: () => run.cancel(), finish: () => run.finish(), finished: run.finished.catch(() => {}) }
}

/**
 * element.animate() for the few words whose animation is a clock or a measure rather than a movement, so it also runs
 * in calm mode. Cancelling such an animation rejects its `finished`; nobody waits for that.
 */
export function run(el: Element, frames: Keyframe[] | PropertyIndexedKeyframes, options: KeyframeAnimationOptions): Animation | undefined {
  const animation = typeof el.animate === 'function' ? el.animate(frames, options) : undefined
  animation?.finished.catch(() => {})
  return animation
}

/** Delay of item `i` in a list of `count`: 40ms apart, the whole list started within 240ms. */
export function staggerDelay(i: number, count: number): number {
  const { step, cap } = spec.stagger
  return i * Math.min(step, count > 1 ? cap / (count - 1) : step)
}
