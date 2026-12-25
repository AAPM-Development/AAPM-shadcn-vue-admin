/**
 * One set of springs for every AAPM stack. The numbers are physical (stiffness, damping, mass), so the
 * same preset feels the same in CSS (`linear()`), WAAPI, motion-v, anime.js, Reanimated, SwiftUI,
 * Compose, Flutter and WPF. `packages/aapm-theme/src/motion-words/motion.json` is the source; the CSS
 * tokens in assets/motion-words.css and the native files are generated or checked against it.
 */
import spec from '../../../../../packages/aapm-theme/src/motion-words/motion.json'

export interface SpringSpec { stiffness: number, damping: number, mass: number }
export type SpringName = keyof typeof spec.spring

export const SPRINGS = spec.spring as Record<SpringName, SpringSpec>

/** Position of a 0 → 1 spring after `t` seconds. `velocity` is in units per second toward the target. */
export function springAt({ stiffness, damping, mass }: SpringSpec, t: number, velocity = 0): number {
  const w0 = Math.sqrt(stiffness / mass)
  const zeta = damping / (2 * Math.sqrt(stiffness * mass))
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta)
    return 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + ((zeta * w0 - velocity) / wd) * Math.sin(wd * t))
  }
  if (zeta === 1)
    return 1 - Math.exp(-w0 * t) * (1 + (w0 - velocity) * t)
  const s = w0 * Math.sqrt(zeta * zeta - 1)
  const a = -zeta * w0 + s
  const b = -zeta * w0 - s
  // x(t) = 1 + A·e^(at) + B·e^(bt) with x(0) = 0 and x'(0) = velocity
  const A = (velocity + b) / (a - b)
  return 1 + A * Math.exp(a * t) - (1 + A) * Math.exp(b * t)
}

/** Milliseconds until the spring stays within 0.2% of its target. */
export function springDuration(s: SpringSpec): number {
  const w0 = Math.sqrt(s.stiffness / s.mass)
  const zeta = s.damping / (2 * Math.sqrt(s.stiffness * s.mass))
  // The envelope decides under-damped springs; an over-damped one is ruled by its slow root.
  const rate = zeta <= 1 ? zeta * w0 : w0 * (zeta - Math.sqrt(zeta * zeta - 1))
  return Math.round(Math.log(500) / rate * 1000)
}

/** Fewest points whose straight lines stay within `tolerance` of the curve (Ramer–Douglas–Peucker). */
function simplify(points: [number, number][], tolerance: number): [number, number][] {
  if (points.length < 3)
    return points
  const [x0, y0] = points[0]!
  const [x1, y1] = points.at(-1)!
  let worst = 0
  let at = 0
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i]!
    const off = Math.abs(y - (y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)))
    if (off > worst) {
      worst = off
      at = i
    }
  }
  if (worst <= tolerance)
    return [points[0]!, points.at(-1)!]
  return [...simplify(points.slice(0, at + 1), tolerance).slice(0, -1), ...simplify(points.slice(at), tolerance)]
}

/** The spring as a CSS `linear()` easing: the compositor runs it, no script per frame. */
export function springLinear(s: SpringSpec, tolerance = 0.0025): string {
  const seconds = springDuration(s) / 1000
  const points = Array.from({ length: 121 }, (_, i): [number, number] => [i / 120, springAt(s, (i / 120) * seconds)])
  points[120] = [1, 1]
  const stops = simplify(points, tolerance).map(([x, y], i, all) => {
    const value = String(+y.toFixed(3))
    return i === 0 || i === all.length - 1 ? value : `${value} ${+(x * 100).toFixed(1)}%`
  })
  return `linear(${stops.join(', ')})`
}

export interface SpringEase { duration: number, easing: string }
const cache = new Map<SpringName, SpringEase>()
let linearSupport: boolean | undefined

/** `{ duration, easing }` for element.animate(); browsers without linear() get the emphasis curve. */
export function springEase(name: SpringName): SpringEase {
  const hit = cache.get(name)
  if (hit)
    return hit
  linearSupport ??= typeof CSS === 'undefined' || typeof CSS.supports !== 'function' || CSS.supports('transition-timing-function', 'linear(0, 1)')
  const s = SPRINGS[name]
  const ease = { duration: springDuration(s), easing: linearSupport ? springLinear(s) : 'cubic-bezier(0.16, 1, 0.3, 1)' }
  cache.set(name, ease)
  return ease
}
