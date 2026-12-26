/**
 * Island: one pill that says what is going on (idle, "Mengunggah 3 berkas", "Selesai"). When its content changes the
 * pill itself becomes the new size: its surface is cut from the old box to the new one, the old words fade out and
 * the new ones fade in. The surface is the pill's `::before` (see surfaces.css), so nothing inside is ever stretched.
 */
import type { Playing } from '../play'

import { ghostOf } from '../live'
import { DURATION, isCalm, play } from '../play'

interface Edges { t: number, r: number, b: number, l: number }
interface Box { left: number, top: number, right: number, bottom: number }
interface Morph { runs: Playing[], ghost?: HTMLElement, out?: Edges, end: () => void }

const SIDES = ['t', 'r', 'b', 'l'] as const
const morphs = new WeakMap<HTMLElement, Morph>()
const calls = new WeakMap<HTMLElement, number>()

/** The surface as it is on screen: half way through a morph it is neither the old box nor the new one. */
function seen(el: HTMLElement, morph?: Morph): Box {
  const { left, top, right, bottom } = el.getBoundingClientRect()
  if (!morph?.out)
    return { left, top, right, bottom }
  const style = getComputedStyle(el)
  const at = (side: string) => Number.parseFloat(style.getPropertyValue(`--mw-island-${side}`)) || 0
  const { out } = morph
  return { left: left - out.l + at('l'), top: top - out.t + at('t'), right: right + out.r - at('r'), bottom: bottom + out.b - at('b') }
}

/**
 * Changes the content of the pill `el` with `update` and lets the pill take its new size. Content that sits in
 * elements (`<span>`) crossfades; bare text simply changes. A call during a morph continues from the size on screen.
 * The pill is a `role="status"`: what it says is read out. Calm mode: the content crossfades, the box just changes.
 */
export async function islandTo(el: HTMLElement, update: () => unknown): Promise<void> {
  if (!el.hasAttribute('role'))
    el.setAttribute('role', 'status')
  const call = (calls.get(el) ?? 0) + 1
  calls.set(el, call)
  const from = seen(el, morphs.get(el))
  morphs.get(el)?.end()
  const old = el.isConnected && from.right > from.left ? ghostOf(el) : undefined
  await update()
  // A later call has taken over: it measured the same box and animates to the latest content.
  if (calls.get(el) !== call || !el.isConnected)
    return
  const to = el.getBoundingClientRect()
  const fresh = [...el.children] as HTMLElement[]
  const runs: Playing[] = []
  const morph: Morph = {
    runs,
    end() {
      if (morphs.get(el) !== morph)
        return
      morphs.delete(el)
      morph.ghost?.remove()
      el.style.removeProperty('--mw-island-out')
      delete el.dataset.mwMorphing
      runs.forEach(run => run.cancel())
    },
  }
  morphs.set(el, morph)

  if (old) {
    old.className = `${el.className} mw-island-ghost`
    old.removeAttribute('role')
    old.style.cssText += `;left:${from.left - to.left - el.clientLeft}px;top:${from.top - to.top - el.clientTop}px;width:${from.right - from.left}px;height:${from.bottom - from.top}px`
    morph.ghost = old
    el.append(old)
    runs.push(play(old, { opacity: [1, 0] }, { duration: DURATION.press, ease: 'exit', calm: 'out', fill: 'forwards' }))
  }
  fresh.forEach(part => runs.push(play(part, { opacity: [0, 1] }, { duration: DURATION.base, delay: 60, calm: 'in' })))

  // How far the old box reaches beyond the new one, and the new one beyond the old: together they span the surface.
  const out: Edges = { t: Math.max(0, to.top - from.top), r: Math.max(0, from.right - to.right), b: Math.max(0, from.bottom - to.bottom), l: Math.max(0, to.left - from.left) }
  const start: Edges = { t: Math.max(0, from.top - to.top), r: Math.max(0, to.right - from.right), b: Math.max(0, to.bottom - from.bottom), l: Math.max(0, from.left - to.left) }
  if (!isCalm() && SIDES.some(side => Math.abs(out[side] - start[side]) >= 0.5)) {
    morph.out = out
    el.dataset.mwMorphing = ''
    el.style.setProperty('--mw-island-out', SIDES.map(side => `${-out[side]}px`).join(' '))
    const frames = Object.fromEntries(SIDES.map(side => [`--mw-island-${side}`, [`${start[side]}px`, `${out[side]}px`]]))
    runs.push(play(el, frames, { spring: 'settle', fill: 'both' }))
  }
  await Promise.all(runs.map(run => run.finished))
  morph.end()
}
