/**
 * Morph: one outline becomes another. Works on path data alone (no DOM), so it runs in the browser, in
 * tests, on a server, and feeds React Native and canvas the same frames.
 *
 * What makes it read as one shape changing, not as points flying about:
 *  1. both outlines are resampled to the same number of points at equal distances;
 *  2. the winding and the starting point of the target are chosen so each point travels the least;
 *  3. rotation, scale and position move on their own, so a turning shape does not shrink on the way.
 */
export interface Pt { x: number, y: number }
interface Sub { points: Pt[], closed: boolean }

const TOKEN = /([a-z])|([-+]?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?)/gi
const ARGS: Record<string, number> = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 }

/** Path data as [command, ...numbers][]; repeated argument groups get their own entry. */
export function parsePath(d: string): [string, ...number[]][] {
  const out: [string, ...number[]][] = []
  let cmd = ''
  let args: number[] = []
  // Arc flags may be written without separators ("a1 1 0 01.5.5"): split them before tokenizing.
  const src = d.replace(/a[^a-df-z]+/gi, arc => arc.replace(/([-+.\d]+(?:e[-+]?\d+)?)[\s,]+([-+.\d]+(?:e[-+]?\d+)?)[\s,]+([-+.\d]+(?:e[-+]?\d+)?)[\s,]*([01])[\s,]*([01])/gi, '$1 $2 $3 $4 $5 '))
  const flush = () => {
    const need = ARGS[cmd.toLowerCase()]
    if (need && args.length === need) {
      out.push([cmd, ...args])
      args = []
      if (cmd === 'm')
        cmd = 'l'
      else if (cmd === 'M')
        cmd = 'L'
    }
  }
  for (const m of src.matchAll(TOKEN)) {
    if (m[1]) {
      cmd = m[1]
      args = []
      if (cmd.toLowerCase() === 'z')
        out.push([cmd])
    }
    else {
      args.push(Number(m[2]))
      flush()
    }
  }
  return out
}

function arcPoints(p0: Pt, [rx0, ry0, turn, large, sweep, x, y]: number[], steps: number): Pt[] {
  let rx = Math.abs(rx0!)
  let ry = Math.abs(ry0!)
  if (!rx || !ry || (p0.x === x && p0.y === y))
    return [{ x: x!, y: y! }]
  const phi = (turn! * Math.PI) / 180
  const [cos, sin] = [Math.cos(phi), Math.sin(phi)]
  const dx = (p0.x - x!) / 2
  const dy = (p0.y - y!) / 2
  const x1 = cos * dx + sin * dy
  const y1 = -sin * dx + cos * dy
  const grow = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry)
  if (grow > 1) {
    rx *= Math.sqrt(grow)
    ry *= Math.sqrt(grow)
  }
  const num = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, num / (rx * rx * y1 * y1 + ry * ry * x1 * x1)))
  const cx1 = (k * rx * y1) / ry
  const cy1 = (-k * ry * x1) / rx
  const cx = cos * cx1 - sin * cy1 + (p0.x + x!) / 2
  const cy = sin * cx1 + cos * cy1 + (p0.y + y!) / 2
  const a0 = Math.atan2((y1 - cy1) / ry, (x1 - cx1) / rx)
  let da = Math.atan2((-y1 - cy1) / ry, (-x1 - cx1) / rx) - a0
  if (sweep && da < 0)
    da += 2 * Math.PI
  if (!sweep && da > 0)
    da -= 2 * Math.PI
  return Array.from({ length: steps }, (_, i) => {
    const a = a0 + (da * (i + 1)) / steps
    return { x: cos * rx * Math.cos(a) - sin * ry * Math.sin(a) + cx, y: sin * rx * Math.cos(a) + cos * ry * Math.sin(a) + cy }
  })
}

const STEPS = 24

/** Every outline of the path as a dense line of points. */
export function flatten(d: string): Sub[] {
  const subs: Sub[] = []
  let cur: Pt = { x: 0, y: 0 }
  let start: Pt = cur
  let control: Pt | null = null
  let before = ''
  const line = () => {
    let sub = subs.at(-1)
    if (!sub || sub.closed)
      subs.push(sub = { points: [cur], closed: false })
    return sub.points
  }
  for (const [name, ...n] of parsePath(d)) {
    const up = name.toUpperCase()
    const o = name === up ? { x: 0, y: 0 } : cur
    const at = (i: number): Pt => ({ x: o.x + n[i]!, y: o.y + n[i + 1]! })
    const mirror = (kinds: string): Pt => (control && kinds.includes(before) ? { x: 2 * cur.x - control.x, y: 2 * cur.y - control.y } : cur)
    const curve = (end: Pt, f: (t: number, u: number) => Pt) => {
      const points = line()
      for (let i = 1; i <= STEPS; i++)
        points.push(f(i / STEPS, 1 - i / STEPS))
      cur = end
    }
    const cubic = (a: Pt, b: Pt, e: Pt) => {
      const p = cur
      curve(e, (t, u) => ({
        x: u ** 3 * p.x + 3 * u * u * t * a.x + 3 * u * t * t * b.x + t ** 3 * e.x,
        y: u ** 3 * p.y + 3 * u * u * t * a.y + 3 * u * t * t * b.y + t ** 3 * e.y,
      }))
      control = b
    }
    const quad = (a: Pt, e: Pt) => {
      const p = cur
      curve(e, (t, u) => ({ x: u * u * p.x + 2 * u * t * a.x + t * t * e.x, y: u * u * p.y + 2 * u * t * a.y + t * t * e.y }))
      control = a
    }
    switch (up) {
      case 'M':
        cur = start = at(0)
        subs.push({ points: [cur], closed: false })
        break
      case 'L':
        line().push(cur = at(0))
        break
      case 'H':
        line().push(cur = { x: o.x + n[0]!, y: cur.y })
        break
      case 'V':
        line().push(cur = { x: cur.x, y: o.y + n[0]! })
        break
      case 'C':
        cubic(at(0), at(2), at(4))
        break
      case 'S':
        cubic(mirror('CS'), at(0), at(2))
        break
      case 'Q':
        quad(at(0), at(2))
        break
      case 'T':
        quad(mirror('QT'), at(0))
        break
      case 'A': {
        const end = at(5)
        line().push(...arcPoints(cur, [...n.slice(0, 5), end.x, end.y], STEPS))
        cur = end
        break
      }
      case 'Z': {
        const sub = subs.at(-1)
        if (sub) {
          if (Math.hypot(cur.x - start.x, cur.y - start.y) > 1e-6)
            sub.points.push(start)
          sub.closed = true
        }
        cur = start
        break
      }
    }
    before = up
    if (!'CSQT'.includes(up))
      control = null
  }
  return subs.filter(s => s.points.length > 1)
}

/** `count` points at equal distances along the line. */
export function resample(points: Pt[], count: number, closed: boolean): Pt[] {
  const lengths = [0]
  for (let i = 1; i < points.length; i++)
    lengths.push(lengths[i - 1]! + Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y))
  const total = lengths.at(-1)!
  let seg = 1
  return Array.from({ length: count }, (_, i) => {
    const target = (total * i) / (closed ? count : count - 1)
    while (seg < points.length - 1 && lengths[seg]! < target)
      seg++
    const a = points[seg - 1]!
    const b = points[seg]!
    const span = lengths[seg]! - lengths[seg - 1]!
    const t = span ? (target - lengths[seg - 1]!) / span : 0
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
  })
}

const centre = (p: Pt[]): Pt => ({ x: p.reduce((s, q) => s + q.x, 0) / p.length, y: p.reduce((s, q) => s + q.y, 0) / p.length })
/** Rounding leaves a dot a size of about 1e-14; dividing by that would throw it off its place. */
const unit = (size: number) => (size < 1e-3 ? 1 : size)
const size = (p: Pt[], c: Pt) => Math.sqrt(p.reduce((s, q) => s + (q.x - c.x) ** 2 + (q.y - c.y) ** 2, 0) / p.length)

/**
 * The order of `b` (start point and direction) closest to `a` once the best turn is taken out. A turn costs
 * a little, so a circle does not spin into a square, while a bar that stands up really rotates.
 */
function align(a: Pt[], b: Pt[], closed: boolean): Pt[] {
  const ca = centre(a)
  const cb = centre(b)
  const area = unit(size(a, ca)) * unit(size(b, cb)) * a.length
  const cost = (list: Pt[], shift: number) => {
    let dot = 0
    let cross = 0
    for (let i = 0; i < a.length; i++) {
      const q = list[(i + shift) % list.length]!
      const [ax, ay, bx, by] = [a[i]!.x - ca.x, a[i]!.y - ca.y, q.x - cb.x, q.y - cb.y]
      dot += ax * bx + ay * by
      cross += ax * by - ay * bx
    }
    return 2 - (2 * Math.hypot(dot, cross)) / area + 0.15 * (Math.atan2(cross, dot) / Math.PI) ** 2
  }
  let best = { list: b, shift: 0, cost: cost(b, 0) }
  for (const list of [b, [...b].reverse()]) {
    for (let shift = 0; shift < (closed ? b.length : 1); shift++) {
      const c = cost(list, shift)
      if (c < best.cost - 1e-9)
        best = { list, shift, cost: c }
    }
  }
  return a.map((_, i) => best.list[(i + best.shift) % b.length]!)
}

/** One outline on its way to another. Plain data, so a plan made on one thread can be drawn on the next. */
interface Track { closed: boolean, from: Pt[], to: Pt[], start: Pt, end: Pt, startSize: number, endSize: number, angle: number }
export interface MorphPlan { from: string, to: string, tracks: Track[] }

/** a → b with rotation, scale and position on separate tracks. */
function track(a: Pt[], b: Pt[], closed: boolean): Track {
  const ca = centre(a)
  const cb = centre(b)
  const sa = size(a, ca)
  const sb = size(b, cb)
  let dot = 0
  let cross = 0
  a.forEach((p, i) => {
    const q = b[i]!
    dot += (p.x - ca.x) * (q.x - cb.x) + (p.y - ca.y) * (q.y - cb.y)
    cross += (p.x - ca.x) * (q.y - cb.y) - (p.y - ca.y) * (q.x - cb.x)
  })
  const flat = sa < 1e-3 || sb < 1e-3 // one side is a dot: nothing to rotate
  const angle = flat ? 0 : Math.atan2(cross, dot)
  const local = (p: Pt, c: Pt, s: number, r: number): Pt => {
    const x = (p.x - c.x) / unit(s)
    const y = (p.y - c.y) / unit(s)
    return { x: x * Math.cos(r) - y * Math.sin(r), y: x * Math.sin(r) + y * Math.cos(r) }
  }
  return { closed, from: a.map(p => local(p, ca, sa, 0)), to: b.map(p => local(p, cb, sb, -angle)), start: ca, end: cb, startSize: sa, endSize: sb, angle }
}

function place({ from, to, start, end, startSize, endSize, angle }: Track, t: number): Pt[] {
  const r = angle * t
  const s = startSize + (endSize - startSize) * t
  const c = { x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t }
  const [cos, sin] = [Math.cos(r), Math.sin(r)]
  return from.map((p, i) => {
    const x = (p.x + (to[i]!.x - p.x) * t) * s
    const y = (p.y + (to[i]!.y - p.y) * t) * s
    return { x: c.x + x * cos - y * sin, y: c.y + x * sin + y * cos }
  })
}

const print = (points: Pt[], closed: boolean) => `M${points.map(p => `${+p.x.toFixed(3)} ${+p.y.toFixed(3)}`).join('L')}${closed ? 'Z' : ''}`

/**
 * The work before the first frame: outlines are paired by nearness; one without a partner grows out of, or folds into,
 * the nearest one.
 */
export function planMorph(from: string, to: string, points = 96): MorphPlan {
  const a = flatten(from)
  const b = flatten(to)
  if (!a.length || !b.length)
    return { from, to, tracks: [] }
  const mid = (s: Sub) => centre(resample(s.points, 24, s.closed))
  const pairs: { a: Sub, b: Sub }[] = []
  const [few, many, flip] = a.length <= b.length ? [a, b, false] as const : [b, a, true] as const
  const free = new Set(many)
  const put = (x: Sub, y: Sub) => pairs.push(flip ? { a: y, b: x } : { a: x, b: y })
  for (const x of few) {
    const c = mid(x)
    const near = [...free].sort((p, q) => Math.hypot(mid(p).x - c.x, mid(p).y - c.y) - Math.hypot(mid(q).x - c.x, mid(q).y - c.y))[0]!
    free.delete(near)
    put(x, near)
  }
  for (const y of free) {
    const c = mid(y)
    const spots = few.flatMap(s => resample(s.points, 24, s.closed))
    const spot = spots.sort((p, q) => Math.hypot(p.x - c.x, p.y - c.y) - Math.hypot(q.x - c.x, q.y - c.y))[0]!
    put({ points: [spot, { ...spot }], closed: y.closed }, y)
  }
  const tracks = pairs.map(({ a, b }) => {
    const closed = a.closed && b.closed
    const pa = resample(a.points, points, closed)
    return track(pa, align(pa, resample(b.points, points, closed), closed), closed)
  })
  return { from, to, tracks }
}

/** t = 0 and t = 1 return the originals exactly; values outside 0..1 are fine (a spring overshoots). */
export function drawMorph({ from, to, tracks }: MorphPlan, t: number): string {
  if (t === 0 || t === 1 || !tracks.length)
    return t < 0.5 ? from : to
  return tracks.map(k => print(place(k, t), k.closed)).join('')
}

/** `morph(from, to)` → `(t) => path data`. */
export function morph(from: string, to: string, points?: number): (t: number) => string {
  const plan = planMorph(from, to, points)
  return t => drawMorph(plan, t)
}
