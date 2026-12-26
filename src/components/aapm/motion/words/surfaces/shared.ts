/** What the words of this set share: one attachment per element, the pose on screen, and the neighbours of a box that changes size. */
import type { Playing, PlayOptions } from '../play'

import { play } from '../play'

type Stop = () => void

const attached = new WeakMap<Element, Map<string, Stop>>()

/** Ends an earlier attachment of `word` to `el`, so that attaching twice leaves one set of listeners. */
export function claim(el: Element, word: string): void {
  attached.get(el)?.get(word)?.()
}

/** Remembers `stop` as the attachment of `word` to `el`; the returned stop runs once. */
export function keep(el: Element, word: string, stop: Stop): Stop {
  const words = attached.get(el) ?? new Map<string, Stop>()
  attached.set(el, words)
  const once = () => {
    if (words.get(word) !== once)
      return
    words.delete(word)
    stop()
  }
  words.set(word, once)
  return once
}

// A type, not an interface: only a type alias is accepted where the DOM wants a `Keyframe`.
// eslint-disable-next-line ts/consistent-type-definitions
export type Pose = { transform: string, opacity: string, clipPath?: string }

/** How an element looks right now, in the middle of an animation too: the frame a reversal starts from. */
export function poseOf(el: Element, clip = false): Pose {
  const style = getComputedStyle(el)
  const pose: Pose = { transform: style.transform && style.transform !== 'none' ? style.transform : 'none', opacity: style.opacity || '1' }
  if (clip && style.clipPath && style.clipPath !== 'none')
    pose.clipPath = style.clipPath
  return pose
}

/**
 * `el` as the box `from` (a clip, and a move for the part of `from` that lies outside), and as itself. The frame is
 * cut, never stretched, so text and corners keep their shape on the way.
 */
export function boxFrames(el: Element, from: DOMRect): { small: Keyframe, full: Keyframe } {
  const now = el.getBoundingClientRect()
  const radius = Number.parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0
  const inset = [from.top - now.top, now.right - from.right, now.bottom - from.bottom, from.left - now.left].map(n => `${Math.max(0, n)}px`).join(' ')
  const x = Math.min(0, from.left - now.left) + Math.max(0, from.right - now.right)
  const y = Math.min(0, from.top - now.top) + Math.max(0, from.bottom - now.bottom)
  return {
    small: { clipPath: `inset(${inset} round ${radius}px)`, transform: `translate(${x}px, ${y}px)` },
    full: { clipPath: `inset(0px round ${radius}px)`, transform: 'none' },
  }
}

/**
 * What a change of size of `el` pushes around: its siblings, and whatever follows its ancestors in the page. Capped,
 * because the point is the few things next to it, not the whole document.
 */
export function neighbours(el: Element, limit = 24): HTMLElement[] {
  const found: HTMLElement[] = []
  const take = (node: Element | null) => {
    if (node instanceof HTMLElement && node !== el && !/^(?:SCRIPT|STYLE|TEMPLATE)$/.test(node.tagName) && found.length < limit)
      found.push(node)
  }
  for (const sibling of el.parentElement?.children ?? [])
    take(sibling)
  for (let up = el.parentElement; up && up !== document.body && found.length < limit; up = up.parentElement) {
    for (let next = up.nextElementSibling; next && found.length < limit; next = next.nextElementSibling)
      take(next)
  }
  return found
}

export type Places = Map<HTMLElement, DOMRect>
export const placesOf = (els: HTMLElement[]): Places => new Map(els.map(el => [el, el.getBoundingClientRect()]))

/** FLIP for the neighbours: each one that the change moved glides from where it was seen to where it now lies. */
export function glide(before: Places, options: PlayOptions = { spring: 'settle' }): Playing[] {
  const runs: Playing[] = []
  for (const [el, old] of before) {
    if (!el.isConnected)
      continue
    const now = el.getBoundingClientRect()
    const dx = old.left - now.left
    const dy = old.top - now.top
    if ((Math.abs(dx) >= 0.5 || Math.abs(dy) >= 0.5) && (old.width || old.height))
      runs.push(play(el, { transform: [`translate(${dx}px, ${dy}px)`, 'none'] }, options))
  }
  return runs
}
