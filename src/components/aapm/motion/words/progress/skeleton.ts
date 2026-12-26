import { DURATION, play } from '../play'
import { after, glide, topsOf } from './shared'

const swapping = new WeakMap<HTMLElement, Promise<void>>()

/**
 * The data is there: the skeleton fades out while the content fades in, in the one grid cell they share
 * (`.mw-skeleton-swap`), and when their heights differ what follows the wrapper glides to its new place.
 *
 *   <div class="mw-skeleton-swap" aria-busy="true"><div aria-hidden="true">…</div><div hidden>…</div></div>
 *
 * Call it the moment the data arrives: there is no minimum time. To load again, the page sets the three attributes
 * back. `follow` names what glides when it is not simply the wrapper's following siblings.
 */
export function swapSkeleton(skeleton: HTMLElement, content: HTMLElement, { follow }: { follow?: HTMLElement[] } = {}): Promise<void> {
  const running = swapping.get(skeleton)
  if (running)
    return running
  const wrap = skeleton.parentElement
  skeleton.setAttribute('aria-hidden', 'true')
  if (skeleton.hidden && !content.hidden) {
    wrap?.removeAttribute('aria-busy')
    return Promise.resolve()
  }
  wrap?.setAttribute('aria-busy', 'true')
  const below = follow ?? (wrap ? after(wrap) : [])
  const before = topsOf(below)
  // Out of the flow, so the cell has the height of the content from the first frame.
  skeleton.dataset.mwLeaving = ''
  content.hidden = false
  const leave = play(skeleton, { opacity: [1, 0] }, { duration: DURATION.exit, ease: 'exit', calm: 'out', fill: 'forwards' })
  const runs = [leave, play(content, { opacity: [0, 1] }, { duration: DURATION.base, calm: 'in' }), ...glide(below, before)]
  const done = Promise.all(runs.map(run => run.finished)).then(() => {
    swapping.delete(skeleton)
    delete skeleton.dataset.mwLeaving
    // The page asked for the skeleton again while it was leaving: that wins.
    if (!content.hidden) {
      skeleton.hidden = true
      wrap?.removeAttribute('aria-busy')
    }
    leave.cancel()
  })
  swapping.set(skeleton, done)
  return done
}
