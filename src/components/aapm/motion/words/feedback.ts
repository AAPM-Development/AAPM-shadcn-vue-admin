/** Words that answer an action: the button that becomes its result, the ripple, the wave, the copy tick. */
import { resize } from './flip'
import { DURATION, isCalm, play } from './play'

export type ActionState = 'idle' | 'busy' | 'done' | 'failed'

/**
 * Morph button: label → loader → result in one shape. The page marks the states:
 *   <button data-aapm-word="morph-button"><span data-state-for="idle">…</span><span data-state-for="busy">…</span>…
 * Only the part for the current state is shown and announced; the box glides to its width.
 */
export function setActionState(button: HTMLElement, state: ActionState): Promise<void> {
  if (button.dataset.state === state)
    return Promise.resolve()
  const parts = [...button.querySelectorAll<HTMLElement>(':scope > [data-state-for]')]
  const leaving = parts.find(p => !p.hidden)
  if (leaving && !isCalm()) {
    const ghost = leaving.cloneNode(true) as HTMLElement
    const b = button.getBoundingClientRect()
    const l = leaving.getBoundingClientRect()
    ghost.removeAttribute('data-state-for')
    ghost.setAttribute('aria-hidden', 'true')
    ghost.style.cssText += `;position:absolute;left:${l.left - b.left - button.clientLeft}px;top:${l.top - b.top - button.clientTop}px;pointer-events:none`
    button.append(ghost)
    void play(ghost, { opacity: [1, 0], transform: ['none', 'scale(0.9)'], filter: ['blur(0px)', 'blur(2px)'] }, { duration: DURATION.exit, ease: 'exit', fill: 'forwards' }).finished.then(() => ghost.remove())
  }
  return resize(button, () => {
    button.dataset.state = state
    button.setAttribute('aria-busy', String(state === 'busy'))
    for (const p of parts)
      p.hidden = p.dataset.stateFor !== state
    const shown = parts.find(p => !p.hidden)
    if (shown)
      play(shown, { opacity: [0, 1], transform: ['scale(0.9)', 'none'], filter: ['blur(2px)', 'blur(0px)'] }, { spring: 'settle', delay: 40, calm: 'in' })
  })
}

/** A wave from the touch point, clipped to the control. Touch answers under the finger. */
export function ripple(el: HTMLElement): () => void {
  const down = (e: PointerEvent) => {
    if (isCalm() || (e.pointerType === 'mouse' && e.button !== 0))
      return
    const b = el.getBoundingClientRect()
    const x = e.clientX - b.left
    const y = e.clientY - b.top
    const r = Math.hypot(Math.max(x, b.width - x), Math.max(y, b.height - y))
    const wave = document.createElement('span')
    wave.className = 'mw-wave'
    wave.setAttribute('aria-hidden', 'true')
    wave.style.cssText = `left:${x - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px`
    el.append(wave)
    void play(wave, [{ transform: 'scale(0)', opacity: 0.22 }, { transform: 'scale(1)', opacity: 0.14, offset: 0.6 }, { transform: 'scale(1)', opacity: 0 }], { duration: 520 }).finished.then(() => wave.remove())
  }
  el.addEventListener('pointerdown', down)
  return () => el.removeEventListener('pointerdown', down)
}

/**
 * Grains thrown once from an element when a rare goal is met (a harvest target, a closed month). Drawn on
 * a canvas that removes itself. Never for a payment that the server has not confirmed.
 */
export function celebrate(origin: HTMLElement, colors: string[] = ['--chart-1', '--chart-5', '--warning-fill', '--chart-3']): Promise<void> {
  if (isCalm())
    return play(origin, { opacity: [0.4, 1] }, { calm: 'in' }).finished as Promise<void>
  const box = origin.getBoundingClientRect()
  const canvas = document.createElement('canvas')
  const size = 320
  const dpr = Math.min(2, devicePixelRatio || 1)
  canvas.width = canvas.height = size * dpr
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = `position:fixed;left:${box.left + box.width / 2 - size / 2}px;top:${box.top + box.height / 2 - size / 2}px;width:${size}px;height:${size}px;pointer-events:none;z-index:60`
  const ctx = canvas.getContext('2d')
  if (!ctx)
    return Promise.resolve()
  document.body.append(canvas)
  const css = getComputedStyle(document.documentElement)
  const palette = colors.map(c => (c.startsWith('--') ? css.getPropertyValue(c).trim() : c)).filter(Boolean)
  const grains = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2 + Math.random() * 0.3
    const speed = 150 + Math.random() * 170
    return { vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 90, r: 2.2 + Math.random() * 2.4, spin: Math.random() * 6, color: palette[i % palette.length]! }
  })
  return new Promise((resolve) => {
    let begin = 0
    const life = 0.85
    const draw = (now: number) => {
      begin ||= now
      const t = (now - begin) / 1000
      ctx.setTransform(dpr, 0, 0, dpr, (size / 2) * dpr, (size / 2) * dpr)
      ctx.clearRect(-size / 2, -size / 2, size, size)
      if (t >= life) {
        canvas.remove()
        resolve()
        return
      }
      const drag = (1 - Math.exp(-3.2 * t)) / 3.2
      ctx.globalAlpha = 1 - (t / life) ** 3
      for (const g of grains) {
        ctx.save()
        ctx.translate(g.vx * drag, g.vy * drag + 260 * t * t)
        ctx.rotate(g.spin * t)
        ctx.fillStyle = g.color
        ctx.beginPath()
        ctx.ellipse(0, 0, g.r * 0.78, g.r * 1.15, 0, 0, Math.PI * 2) // a grain, not a paper strip
        ctx.fill()
        ctx.restore()
      }
      requestAnimationFrame(draw)
    }
    requestAnimationFrame(draw)
  })
}

/**
 * Toasts as one deck: the newest in front, older ones step back and shrink; hovering or focusing the
 * region spreads them. Call after adding or removing a card.
 */
export function layoutDeck(region: HTMLElement, options: { gap?: number, peek?: number, open?: boolean } = {}) {
  const { gap = 8, peek = 10, open = false } = options
  const cards = [...region.children].reverse() as HTMLElement[]
  let y = 0
  cards.forEach((card, i) => {
    const hidden = !open && i > 2
    card.style.setProperty('--mw-y', `${open ? -y : -i * peek}px`)
    card.style.setProperty('--mw-s', String(open ? 1 : 1 - i * 0.05))
    card.style.zIndex = String(cards.length - i)
    card.style.opacity = hidden ? '0' : '1'
    card.inert = hidden
    y += card.offsetHeight + gap
  })
}
