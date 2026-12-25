/** Lines that draw themselves, things that travel a route, and steps that belong to one scene. Runs on anime.js. */
import { loadAnime } from './anime'
import { DURATION, isCalm, play } from './play'

/** Draws every stroke of a drawing in order. For one hero illustration or a signature, not for icons in a list. */
export async function drawLines(svg: SVGElement, { duration = 700, gap = 90 } = {}): Promise<void> {
  if (isCalm()) {
    await play(svg, {}, { calm: 'in' }).finished
    return
  }
  svg.style.visibility = 'hidden' // the finished drawing must not flash while the engine loads
  try {
    const { animate, createDrawable, stagger } = await loadAnime()
    const lines = createDrawable(svg.querySelectorAll('path, line, circle, polyline, rect'))
    const run = animate(lines, { draw: ['0 0', '0 1'], duration, delay: stagger(gap), ease: 'inOut(3)' })
    svg.style.visibility = ''
    await run
  }
  finally {
    svg.style.visibility = ''
  }
}

/** Moves `el` along an SVG path at a steady pace, turned to its direction. `from`/`to` are shares of the way. */
export async function travel(el: HTMLElement | SVGElement, path: SVGPathElement, { duration = 1600, from = 0, to = 1 } = {}): Promise<void> {
  const { animate, createMotionPath } = await loadAnime()
  const way = createMotionPath(path)
  const at = (axis: 'translateX' | 'translateY' | 'rotate') => way[axis]
  const run = animate(el, { translateX: at('translateX'), translateY: at('translateY'), rotate: at('rotate'), duration, ease: 'inOut(2)', autoplay: false })
  if (isCalm()) {
    run.seek(duration * to)
    return
  }
  run.seek(duration * from)
  await animate(run, { currentTime: duration * to, duration: Math.max(DURATION.travel, duration * Math.abs(to - from)), ease: 'inOut(2)' })
}
