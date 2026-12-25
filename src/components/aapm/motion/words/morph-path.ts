import type { SpringName } from './spring'

import { isCalm } from './play'
import { morph } from './shape'
import { springAt, springDuration, SPRINGS } from './spring'

const running = new WeakMap<SVGPathElement, () => void>()

/**
 * Morphs a `<path>` to new path data on a spring. Calling it again mid-way starts from the shape on
 * screen, so a double click never jumps. Resolves when the exact target path is in place.
 */
export function morphPath(el: SVGPathElement, to: string, options: { spring?: SpringName, points?: number } = {}): Promise<void> {
  running.get(el)?.()
  const from = el.getAttribute('d') ?? ''
  if (from === to || !from || isCalm() || typeof requestAnimationFrame === 'undefined') {
    el.setAttribute('d', to)
    return Promise.resolve()
  }
  const at = morph(from, to, options.points)
  const spring = SPRINGS[options.spring ?? 'settle']
  const total = springDuration(spring)
  return new Promise((resolve) => {
    let begin = 0
    let frame = 0
    const stop = () => {
      cancelAnimationFrame(frame)
      running.delete(el)
      resolve()
    }
    const step = (now: number) => {
      begin ||= now
      const t = now - begin
      if (t >= total) {
        el.setAttribute('d', to)
        stop()
        return
      }
      el.setAttribute('d', at(springAt(spring, t / 1000)))
      frame = requestAnimationFrame(step)
    }
    running.set(el, stop)
    frame = requestAnimationFrame(step)
  })
}
