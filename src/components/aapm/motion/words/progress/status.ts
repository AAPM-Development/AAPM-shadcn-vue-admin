import type { Playing } from '../play'

import { DURATION, isCalm, play } from '../play'

export type StatusTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'
interface Side { left: number, right: number }
interface Change { seen: () => Side | undefined, stop: () => void }

const changing = new WeakMap<HTMLElement, Change>()

/** The dot and the label, made from a chip that only holds its text. */
function parts(chip: HTMLElement) {
  let dot = chip.querySelector<HTMLElement>(':scope > i')
  let text = chip.querySelector<HTMLElement>(':scope > [data-mw-label]')
  if (!text) {
    text = document.createElement('span')
    text.dataset.mwLabel = ''
    text.append(...[...chip.childNodes].filter(node => node !== dot))
    chip.append(text)
  }
  if (!dot) {
    dot = document.createElement('i')
    dot.setAttribute('aria-hidden', 'true')
    chip.prepend(dot)
  }
  return { dot, text }
}

/** What is visible of a clipped element: its box, less what `clip-path: inset()` holds back right now. */
function shown(el: HTMLElement): Side {
  const box = el.getBoundingClientRect()
  const cut = getComputedStyle(el).clipPath.match(/^inset\(([^)]*?)(?: round|\))/)?.[1]?.split(/\s+/).map(Number.parseFloat) ?? []
  const [, right = cut[0] ?? 0, , left = right] = cut
  return { left: box.left + (left || 0), right: box.right - (right || 0) }
}

/**
 * A status chip moves to its new state (`.mw-status`): the colours crossfade, the dot pulses once, the old label
 * fades into the new one and the surface of the chip follows to its new size (a clipped copy of the surface, never
 * the width). `data-tone` is the rest state: `<span class="mw-status" data-tone="info"><i></i><span data-mw-label>…`
 * looks right without script. Called again half way, it goes on from the size the chip shows at that moment.
 */
export function setStatus(chip: HTMLElement, tone: StatusTone, label: string): Promise<void> {
  const { dot, text } = parts(chip)
  const old = text.textContent ?? ''
  const toned = chip.dataset.tone !== tone
  if (!toned && old === label)
    return Promise.resolve()
  const before = changing.get(chip)
  const first = before?.seen() ?? chip.getBoundingClientRect()
  before?.stop()
  chip.dataset.tone = tone
  text.textContent = label
  const last = chip.getBoundingClientRect()
  if (!last.width)
    return Promise.resolve()

  const runs: Playing[] = []
  const added: HTMLElement[] = []
  const ghost = (name: string) => {
    const el = document.createElement('span')
    el.setAttribute('aria-hidden', 'true')
    el.setAttribute(name, '')
    added.push(el)
    return el
  }
  if (old !== label) {
    const place = text.getBoundingClientRect()
    const leaving = ghost('data-mw-ghost')
    leaving.textContent = old
    leaving.style.cssText = `position:absolute;left:${place.left - last.left - chip.clientLeft}px;top:${place.top - last.top - chip.clientTop}px;white-space:nowrap;pointer-events:none`
    chip.append(leaving)
    runs.push(
      play(leaving, { opacity: [1, 0] }, { duration: DURATION.exit, ease: 'exit', calm: 'out', fill: 'forwards' }),
      play(text, { opacity: [0, 1] }, { duration: DURATION.base, delay: 40, calm: 'in' }),
    )
  }
  let surface: HTMLElement | undefined
  if (!isCalm() && (Math.abs(first.left - last.left) >= 0.5 || Math.abs(first.right - last.right) >= 0.5)) {
    // One copy of the surface as wide as both sizes together; clipping it from the old size to the new is the move.
    const left = Math.min(first.left, last.left)
    const right = Math.max(first.right, last.right)
    const round = getComputedStyle(chip).borderRadius || '0px'
    const cut = (side: Side) => `inset(0px ${right - side.right}px 0px ${side.left - left}px round ${round})`
    surface = ghost('data-mw-surface')
    surface.style.cssText = `position:absolute;top:0;bottom:0;left:${left - last.left - chip.clientLeft}px;width:${right - left}px;pointer-events:none`
    chip.dataset.mwResizing = ''
    chip.prepend(surface)
    runs.push(play(surface, { clipPath: [cut(first), cut(last)] }, { duration: DURATION.base, fill: 'forwards' }))
  }
  if (toned)
    runs.push(play(dot, { transform: ['scale(1)', 'scale(1.7)', 'scale(1)'] }, { duration: 320 }))

  const change: Change = {
    seen: () => surface?.isConnected ? shown(surface) : undefined,
    stop() {
      runs.forEach(run => run.cancel())
      added.forEach(el => el.remove())
      delete chip.dataset.mwResizing
      if (changing.get(chip) === change)
        changing.delete(chip)
    },
  }
  changing.set(chip, change)
  return Promise.all(runs.map(run => run.finished)).then(() => {
    if (changing.get(chip) === change)
      change.stop()
  })
}
