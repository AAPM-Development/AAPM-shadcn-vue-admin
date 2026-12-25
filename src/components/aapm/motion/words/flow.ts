/**
 * Diagrams that show where something goes: a line draws itself between two parts, then light travels
 * along it. After Stripe's product diagrams; here for feed, eggs and approvals moving through the ERP.
 */
import { DURATION, isCalm, play } from './play'

const SVG = 'http://www.w3.org/2000/svg'

/** A rounded elbow from the right (or bottom) edge of `a` to the facing edge of `b`, in `root` coordinates. */
export function connectorPath(root: Element, a: Element, b: Element, bend = 12): string {
  const o = root.getBoundingClientRect()
  const p = a.getBoundingClientRect()
  const q = b.getBoundingClientRect()
  const sideways = q.left >= p.right - 1 || q.right <= p.left + 1
  const flip = sideways ? q.left < p.left : q.top < p.top
  const [x1, y1, x2, y2] = sideways
    ? [flip ? p.left : p.right, p.top + p.height / 2, flip ? q.right : q.left, q.top + q.height / 2]
    : [p.left + p.width / 2, flip ? p.top : p.bottom, q.left + q.width / 2, flip ? q.bottom : q.top]
  const f = (n: number) => +n.toFixed(1)
  const [X1, Y1, X2, Y2] = [x1 - o.left, y1 - o.top, x2 - o.left, y2 - o.top]
  if (Math.abs(sideways ? Y2 - Y1 : X2 - X1) < 1)
    return `M${f(X1)} ${f(Y1)}L${f(X2)} ${f(Y2)}`
  const sx = Math.sign(X2 - X1)
  const sy = Math.sign(Y2 - Y1)
  const r = Math.min(bend, Math.abs(X2 - X1) / 2, Math.abs(Y2 - Y1) / 2)
  const mx = (X1 + X2) / 2
  const my = (Y1 + Y2) / 2
  return sideways
    ? `M${f(X1)} ${f(Y1)}H${f(mx - sx * r)}Q${f(mx)} ${f(Y1)} ${f(mx)} ${f(Y1 + sy * r)}V${f(Y2 - sy * r)}Q${f(mx)} ${f(Y2)} ${f(mx + sx * r)} ${f(Y2)}H${f(X2)}`
    : `M${f(X1)} ${f(Y1)}V${f(my - sy * r)}Q${f(X1)} ${f(my)} ${f(X1 + sx * r)} ${f(my)}H${f(X2 - sx * r)}Q${f(X2)} ${f(my)} ${f(X2)} ${f(my + sy * r)}V${f(Y2)}`
}

/**
 * Draws a connector for every `[data-flow-to="id"]` inside `root` and keeps it right when the parts move.
 * `pulse()` sends one light along the line from a part, for one real event; nothing loops on its own.
 */
export function flowLines(root: HTMLElement) {
  const svg = document.createElementNS(SVG, 'svg')
  svg.setAttribute('class', 'mw-flow')
  svg.setAttribute('aria-hidden', 'true')
  root.prepend(svg)
  const lines = new Map<HTMLElement, SVGPathElement[]>()
  let drawn = false
  const targets = (el: HTMLElement) => (el.dataset.flowTo ?? '').split(' ').flatMap((id) => {
    const t = id && root.querySelector<HTMLElement>(`#${CSS.escape(id)}`)
    return t ? [t] : []
  })
  const place = () => {
    for (const el of root.querySelectorAll<HTMLElement>('[data-flow-to]')) {
      const paths = targets(el).map((t, i) => {
        const path = lines.get(el)?.[i] ?? svg.appendChild(document.createElementNS(SVG, 'path'))
        path.setAttribute('d', connectorPath(root, el, t))
        path.setAttribute('pathLength', '1')
        return path
      })
      lines.set(el, paths)
    }
  }
  const draw = async () => {
    drawn = true
    let i = 0
    await Promise.all([...lines.values()].flat().map(p => play(p, { strokeDasharray: ['0 1', '1 1'] }, { duration: DURATION.reveal, ease: 'through', delay: i++ * 90, calm: 'in' }).finished))
  }
  const pulse = async (from: HTMLElement) => {
    if (isCalm())
      return
    await Promise.all((lines.get(from) ?? []).map(async (line) => {
      const light = line.cloneNode() as SVGPathElement
      light.setAttribute('class', 'mw-flow-light')
      svg.append(light)
      const ms = Math.min(900, 320 + line.getTotalLength() * 2)
      // pathLength is 1: a dash of 0.18 enters at the start and leaves past the end.
      await play(light, { strokeDasharray: ['0.18 2', '0.18 2'], strokeDashoffset: [0.18, -1] }, { duration: ms, ease: 'linear' }).finished
      light.remove()
    }))
  }
  place()
  const ro = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(place)
  ro?.observe(root)
  root.querySelectorAll<HTMLElement>('[data-flow-to]').forEach(el => ro?.observe(el))
  return { draw, pulse, place, isDrawn: () => drawn, stop: () => {
    ro?.disconnect()
    svg.remove()
  } }
}
