/** Conversions more than one platform needs. */

/** `#rrggbb[aa]` as 0xAARRGGBB, the order Android, Flutter and WPF use. */
export const argb = hex => `0x${`${hex.slice(7) || 'ff'}${hex.slice(1, 7)}`.toUpperCase()}`

export const pascal = name => name[0].toUpperCase() + name.slice(1)

export const lines = (entries, line) => entries.map(line).join('\n')

const round = n => +n.toFixed(4)

/** One SVG arc as cubic curves of at most a quarter turn each (SVG 1.1, appendix F.6). */
function arc([x0, y0], [rx, ry, turn, large, sweep, x, y]) {
  const phi = (turn * Math.PI) / 180
  const [cos, sin] = [Math.cos(phi), Math.sin(phi)]
  const [dx, dy] = [(x0 - x) / 2, (y0 - y) / 2]
  const [x1, y1] = [cos * dx + sin * dy, cos * dy - sin * dx]
  const grow = Math.max(1, Math.sqrt((x1 / rx) ** 2 + (y1 / ry) ** 2))
  rx *= grow
  ry *= grow
  const rest = Math.max(0, (rx * ry) ** 2 - (rx * y1) ** 2 - (ry * x1) ** 2)
  const k = (large === sweep ? -1 : 1) * Math.sqrt(rest / ((rx * y1) ** 2 + (ry * x1) ** 2))
  const [cx1, cy1] = [(k * rx * y1) / ry, (-k * ry * x1) / rx]
  const from = Math.atan2((y1 - cy1) / ry, (x1 - cx1) / rx)
  let sweepAngle = Math.atan2((-y1 - cy1) / ry, (-x1 - cx1) / rx) - from
  if (sweep && sweepAngle < 0)
    sweepAngle += 2 * Math.PI
  if (!sweep && sweepAngle > 0)
    sweepAngle -= 2 * Math.PI
  const place = (px, py) => [cos * rx * px - sin * ry * py + cos * cx1 - sin * cy1 + (x0 + x) / 2, sin * rx * px + cos * ry * py + sin * cx1 + cos * cy1 + (y0 + y) / 2]
  const count = Math.ceil(Math.abs(sweepAngle) / (Math.PI / 2) - 1e-9)
  const step = sweepAngle / count
  const reach = (4 / 3) * Math.tan(step / 4)
  return Array.from({ length: count }, (_, i) => {
    const [a, b] = [from + i * step, from + (i + 1) * step]
    return ['C', ...place(Math.cos(a) - reach * Math.sin(a), Math.sin(a) + reach * Math.cos(a)), ...place(Math.cos(b) + reach * Math.sin(b), Math.sin(b) - reach * Math.cos(b)), ...place(Math.cos(b), Math.sin(b))]
  })
}

/**
 * Path data with absolute M, L, C and Z only, one space between all parts. SwiftUI and Flutter have no reader for SVG
 * paths; this form needs ten lines instead of a library.
 */
export function plainPath(parsePath, d) {
  const out = []
  let at = [0, 0]
  let start = at
  let control = null
  for (const [name, ...n] of parsePath(d)) {
    const command = name.toUpperCase()
    const [ox, oy] = name === command ? [0, 0] : at
    const point = i => [n[i] + ox, n[i + 1] + oy]
    let steps
    switch (command) {
      case 'M':
        steps = [['M', ...(start = point(0))]]
        break
      case 'L':
        steps = [['L', ...point(0)]]
        break
      case 'H':
        steps = [['L', n[0] + ox, at[1]]]
        break
      case 'V':
        steps = [['L', at[0], n[0] + oy]]
        break
      case 'C':
        steps = [['C', ...point(0), ...point(2), ...point(4)]]
        break
      case 'S':
        steps = [['C', ...(control ? [2 * at[0] - control[0], 2 * at[1] - control[1]] : at), ...point(0), ...point(2)]]
        break
      case 'A':
        steps = arc(at, [...n.slice(0, 5), ...point(5)])
        break
      case 'Z':
        steps = [['Z']]
        break
      default:
        throw new Error(`Cannot export the path command ${name}`)
    }
    out.push(...steps)
    const last = steps.at(-1)
    at = command === 'Z' ? start : last.slice(-2)
    control = 'CS'.includes(command) ? last.slice(3, 5) : null
  }
  return out.map(([c, ...n]) => [c, ...n.map(round)].join(' ')).join(' ')
}
