/**
 * Coming soon: the AAPM icon built from particles (spiral intro, shimmer, pointer reaction, tap burst)
 * — port of the particle-logo block in D:\SA\ASSET\aapm-static-pages\src\engine.js (constants verbatim).
 */
import { ICON_PATHS } from './brand'

export interface ParticleLogo {
  start: () => void
  frame: (now: number, n: number) => void
  /** Index of the shimmer sweep running at `now` (-1 before the first): the engine sends an egg-field wave on each new one. */
  sweep: (now: number) => number
  resize: () => void
  still: () => void
  destroy: () => void
}

interface Dot {
  hx: number
  hy: number
  x: number
  y: number
  vx: number
  vy: number
  o: 0 | 1
  hr: number
  ha: number
  sr: number
  sa: number
  dl: number
}

const cl = (t: number, a = 0, b = 1) => (t < a ? a : t > b ? b : t)
const expoOut = (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t))
function expoInOut(t: number) {
  return t <= 0
    ? 0
    : t >= 1
      ? 1
      : t < 0.5
        ? 2 ** (20 * t - 10) / 2
        : (2 - 2 ** (-20 * t + 10)) / 2
}
function lerp(a: number[], b: number[], t: number) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ]
}
function css(q: number[]) {
  return `rgb(${q[0] | 0},${q[1] | 0},${q[2] | 0})`
}

/**
 * V2: colours come from the design tokens; the pointer glow and the shimmer are natural green shades on
 * the green dots only (the source swept lime/orange) — the orange comb keeps the logo's own colour.
 */
export interface ParticlePalette {
  green: number[]
  orange: number[]
  sheen: number[]
}

export function createParticleLogo(
  canvas: HTMLCanvasElement,
  still: boolean,
  palette: () => ParticlePalette,
): ParticleLogo | null {
  const lc = canvas.getContext('2d')
  if (!lc)
    return null
  const P_O = new Path2D(ICON_PATHS.orange)
  const P_G = new Path2D(ICON_PATHS.green)
  const BOX = { w: 82.4, h: 90.67 }
  const S = 260
  const GAP = 6
  const R0 = 2.15
  const G0 = (S - GAP * Math.floor(S / GAP)) / 2 + GAP / 2
  const K = { g: [0, 0, 0], o: [0, 0, 0], a: [0, 0, 0] }
  /* re-read on resize, which the engine also calls when the appearance flips */
  const paint = () => {
    const p = palette()
    K.g = p.green
    K.o = p.orange
    K.a = p.sheen
  }
  const ac = new AbortController()
  let LD = 1
  const pts: Dot[] = []
  const size = () => {
    LD = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = S * LD
    canvas.height = S * LD
  }
  /* sample the icon into a dot grid; each dot spirals in from outside during the intro */
  const sample = () => {
    const c0 = document.createElement('canvas')
    c0.width = c0.height = S
    const x = c0.getContext('2d', { willReadFrequently: true })
    if (!x)
      return
    const sc = (S * 0.84) / BOX.h
    x.setTransform(
      sc,
      0,
      0,
      sc,
      (S - BOX.w * sc) / 2,
      (S - BOX.h * sc) / 2,
    )
    x.fillStyle = '#00ff00'
    x.fill(P_G, 'evenodd')
    x.fillStyle = '#ff0000'
    x.fill(P_O, 'evenodd')
    const d = x.getImageData(0, 0, S, S).data
    const at = (px: number, py: number) => {
      px = Math.max(0, Math.min(S - 1, Math.round(px)))
      py = Math.max(0, Math.min(S - 1, Math.round(py)))
      const q = (py * S + px) * 4
      return [d[q], d[q + 1], d[q + 3]]
    }
    const OFF = [
      [0, 0],
      [-1.3, 0],
      [1.3, 0],
      [0, -1.3],
      [0, 1.3],
    ]
    for (let y = G0; y < S; y += GAP) {
      for (let xx = G0; xx < S; xx += GAP) {
        let a = 0
        let r = 0
        let g = 0
        for (const [dx, dy] of OFF) {
          const q = at(xx + dx, y + dy)
          if (q[2] > a)
            a = q[2]
          r += q[0]
          g += q[1]
        }
        if (a <= 118)
          continue
        const hr = Math.hypot(xx - S / 2, y - S / 2)
        const ha = Math.atan2(y - S / 2, xx - S / 2)
        pts.push({
          hx: xx,
          hy: y,
          x: xx,
          y,
          vx: 0,
          vy: 0,
          o: r > g ? 1 : 0,
          hr,
          ha,
          sr: hr + S * (0.32 + Math.random() * 0.28),
          sa: ha - 2.1 - Math.random() * 0.5,
          dl: (hr / (S / 2)) * 420 + Math.random() * 260,
        })
      }
    }
  }
  const INTRO = 1500
  let t0 = performance.now() + 150
  let shimmer0 = performance.now() + 2600
  const introEnd = () => t0 + 420 + 260 + INTRO
  const lm = { x: -9999, y: -9999 }
  const draw = (now: number) => {
    lc.setTransform(LD, 0, 0, LD, 0, 0)
    lc.clearRect(0, 0, S, S)
    const intro = !still && now < introEnd()
    const cr = 84
    let sp = -1e9
    if (!still && now > shimmer0) {
      const cyc = (now - shimmer0) % 7400
      if (cyc < 1800)
        sp = -80 + expoInOut(cyc / 1800) * (2 * S + 160)
    }
    const pG = new Path2D()
    const pO = new Path2D()
    const special: (number | string)[] = []
    for (const p of pts) {
      let x = p.x
      let y = p.y
      let r = R0
      let al = 1
      if (intro) {
        const tt = cl((now - t0 - p.dl) / INTRO)
        if (tt <= 0)
          continue
        const e = expoOut(tt)
        const rr = p.sr + (p.hr - p.sr) * e
        const aa = p.sa + (p.ha - p.sa) * e
        x = S / 2 + Math.cos(aa) * rr
        y = S / 2 + Math.sin(aa) * rr
        r = R0 * (0.35 + 0.65 * e)
        al = cl(tt * 2.6)
      }
      const dm = Math.hypot(x - lm.x, y - lm.y)
      const ds = Math.abs(x + y - sp)
      if (dm < cr || ds < 40 || al < 1) {
        const base = p.o ? K.o : K.g
        let col = base
        if (dm < cr) {
          const t = dm / cr
          if (!p.o)
            col = lerp(K.a, base, t)
          r *= 1 + (1 - t) * 0.22
        }
        if (ds < 40) {
          const f = 1 - ds / 40
          const f2 = f * f * (3 - 2 * f)
          if (!p.o)
            col = lerp(col, K.a, f2 * 0.9)
          r *= 1 + 0.38 * f2
        }
        special.push(x, y, r, css(col), al)
      }
      else {
        const P = p.o ? pO : pG
        P.moveTo(x + r, y)
        P.arc(x, y, r, 0, Math.PI * 2)
      }
    }
    lc.fillStyle = css(K.g)
    lc.fill(pG)
    lc.fillStyle = css(K.o)
    lc.fill(pO)
    for (let i = 0; i < special.length; i += 5) {
      lc.globalAlpha = special[i + 4] as number
      lc.fillStyle = special[i + 3] as string
      lc.beginPath()
      lc.arc(
        special[i] as number,
        special[i + 1] as number,
        special[i + 2] as number,
        0,
        Math.PI * 2,
      )
      lc.fill()
    }
    lc.globalAlpha = 1
  }
  const physics = (n: number) => {
    const reach = 62
    for (let s = 0; s < n; s++) {
      for (const p of pts) {
        const dx = p.x - lm.x
        const dy = p.y - lm.y
        if (dx < reach && dx > -reach && dy < reach && dy > -reach) {
          const d = Math.hypot(dx, dy)
          if (d < reach && d > 0.01) {
            const f = (1 - d / reach) * 1.25
            p.vx += (dx / d) * f
            p.vy += (dy / d) * f
          }
        }
        p.vx += (p.hx - p.x) * 0.048
        p.vy += (p.hy - p.y) * 0.048
        p.vx *= 0.83
        p.vy *= 0.83
        p.x += p.vx
        p.y += p.vy
      }
    }
  }
  const burst = (qx: number, qy: number) => {
    for (const p of pts) {
      const dx = p.x - qx
      const dy = p.y - qy
      const d = Math.hypot(dx, dy) || 1
      const f = Math.max(0, 1 - d / (S * 0.9)) * 20
      p.vx += (dx / d) * f
      p.vy += (dy / d) * f
    }
  }
  const toLocal = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    return [
      ((e.clientX - r.left) * S) / r.width,
      ((e.clientY - r.top) * S) / r.height,
    ]
  }
  window.addEventListener(
    'pointermove',
    (e) => {
      const q = toLocal(e)
      lm.x = q[0]
      lm.y = q[1]
    },
    { passive: true, signal: ac.signal },
  )
  document.documentElement.addEventListener(
    'pointerleave',
    () => {
      lm.x = lm.y = -9999
    },
    { signal: ac.signal },
  )
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (still || performance.now() < introEnd())
        return
      const q = toLocal(e)
      burst(q[0], q[1])
    },
    { signal: ac.signal },
  )
  canvas.addEventListener(
    'keydown',
    (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && !still) {
        e.preventDefault()
        burst(S / 2, S / 2)
      }
    },
    { signal: ac.signal },
  )
  size()
  paint()
  sample()
  return {
    start() {
      t0 = performance.now() + 120
      shimmer0 = t0 + 2500
    },
    frame(now, n) {
      if (!still && now >= introEnd())
        physics(n)
      draw(now)
    },
    sweep(now) {
      return still || now < shimmer0
        ? -1
        : Math.floor((now - shimmer0) / 7400)
    },
    resize() {
      size()
      paint()
      if (still)
        draw(performance.now() + 1e5)
    },
    still() {
      draw(performance.now() + 1e5)
    },
    destroy() {
      ac.abort()
    },
  }
}
