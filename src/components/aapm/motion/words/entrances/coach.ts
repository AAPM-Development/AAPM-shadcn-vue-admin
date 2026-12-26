import type { Playing } from '../play'

import { isCalm, play } from '../play'

export interface CoachStep {
  /** An element, or a selector looked up when the step opens. */
  target: Element | string
  title: string
  text: string
}
export interface CoachOptions {
  labels?: Partial<Record<'back' | 'next' | 'done' | 'close', string>>
  /** "Langkah 2 dari 4" */
  count?: (step: number, of: number) => string
  /** Space between the target and the edge of the light, in px. */
  pad?: number
  /** `finished` is false when the tour was left early. */
  onEnd?: (finished: boolean) => void
}

/**
 * A short tour. The page dims except for one hole, which glides from target to target, and a card beside it explains.
 * It is a modal `<dialog>`: the page behind takes neither pointer nor focus, Escape leaves, and the focus returns to
 * where it was. A step whose target is not on the page is skipped.
 */
export function coachMarks(steps: CoachStep[], options: CoachOptions = {}): { start: () => void, stop: () => void } {
  const text = { back: 'Kembali', next: 'Lanjut', done: 'Selesai', close: 'Tutup panduan', ...options.labels }
  const count = options.count ?? ((step, of) => `Langkah ${step} dari ${of}`)
  const pad = options.pad ?? 6
  let layer: HTMLDialogElement | undefined
  let tour: CoachStep[] = []
  let at = 0
  let origin: Element | null = null
  let runs: Playing[] = []

  const find = (step: CoachStep) => typeof step.target === 'string' ? document.querySelector(step.target) : step.target.isConnected ? step.target : null
  const part = <T extends HTMLElement>(name: string) => layer!.querySelector<T>(`[data-mw-coach="${name}"]`)!

  /** Puts the light on the target and the card beside it. */
  function place() {
    const target = layer && find(tour[at]!)
    if (!target)
      return
    const box = target.getBoundingClientRect()
    const hole = part('hole')
    Object.assign(hole.style, { left: `${box.left - pad}px`, top: `${box.top - pad}px`, width: `${box.width + pad * 2}px`, height: `${box.height + pad * 2}px` })
    const card = part('card')
    const own = card.getBoundingClientRect()
    const below = box.bottom + pad + 12 + own.height <= window.innerHeight - 8
    const above = box.top - pad - 12 - own.height
    card.style.left = `${Math.max(12, Math.min(box.left - pad, window.innerWidth - own.width - 12))}px`
    card.style.top = `${below ? box.bottom + pad + 12 : above >= 8 ? above : window.innerHeight - own.height - 12}px`
  }
  function show(index: number, first = false) {
    const hole = part('hole')
    const card = part('card')
    const before = hole.getBoundingClientRect()
    runs.forEach(run => run.cancel())
    at = index
    find(tour[at]!)!.scrollIntoView?.({ block: 'center', behavior: 'instant' })
    part('title').textContent = tour[at]!.title
    part('text').textContent = tour[at]!.text
    part('count').textContent = count(at + 1, tour.length)
    part('back').hidden = at === 0
    part('next').textContent = at === tour.length - 1 ? text.done : text.next
    place()
    const now = hole.getBoundingClientRect()
    runs = [play(card, { opacity: [0, 1], transform: ['translateY(6px)', 'none'] }, { duration: 200, calm: 'in' })]
    if (first)
      runs.push(play(layer!, { opacity: [0, 1] }, { duration: 200, calm: 'in' }))
    else if (!isCalm() && now.width && now.height)
      runs.push(play(hole, { transform: [`translate(${before.left - now.left}px, ${before.top - now.top}px) scale(${before.width / now.width}, ${before.height / now.height})`, 'none'] }, { spring: 'settle' }))
    part('next').focus({ preventScroll: true })
  }
  function end(finished: boolean) {
    const old = layer
    if (!old)
      return
    layer = undefined
    removeEventListener('resize', place)
    removeEventListener('scroll', place, true)
    runs.forEach(run => run.cancel())
    void play(old, { opacity: [1, 0] }, { duration: 140, ease: 'exit', calm: 'out', fill: 'forwards' }).finished.then(() => {
      old.close?.()
      old.remove()
      if (origin instanceof HTMLElement && origin.isConnected)
        origin.focus({ preventScroll: true })
    })
    options.onEnd?.(finished)
  }
  function start() {
    if (layer)
      return
    tour = steps.filter(find)
    if (!tour.length)
      return
    origin = document.activeElement
    layer = document.createElement('dialog')
    layer.className = 'mw-coach'
    layer.setAttribute('aria-labelledby', 'mw-coach-title')
    layer.innerHTML = '<div data-mw-coach="hole"></div><div data-mw-coach="card"><p data-mw-coach="count"></p><h2 id="mw-coach-title" data-mw-coach="title"></h2><p data-mw-coach="text" aria-live="polite"></p><div data-mw-coach="actions"><button type="button" data-mw-coach="close"></button><button type="button" data-mw-coach="back"></button><button type="button" data-mw-coach="next"></button></div></div>'
    document.body.append(layer)
    part('close').textContent = text.close
    part('back').textContent = text.back
    part('close').addEventListener('click', () => end(false))
    part('back').addEventListener('click', () => show(at - 1))
    part('next').addEventListener('click', () => at < tour.length - 1 ? show(at + 1) : end(true))
    layer.addEventListener('cancel', (event) => {
      event.preventDefault()
      end(false)
    })
    layer.showModal?.()
    addEventListener('resize', place)
    addEventListener('scroll', place, true)
    show(0, true)
  }
  return { start, stop: () => end(false) }
}
