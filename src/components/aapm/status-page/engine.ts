/**
 * AAPM status-page engine — port of D:\SA\ASSET\aapm-static-pages\src\engine.js (constants verbatim).
 * V2 adaptations: scoped to one root element (not document), returns a cleanup for Inertia/Vue
 * unmounts, canvas colours come from the design tokens (light/dark follow the app), and
 * actions/clock/fills are left to the Vue component. Pieces: the egg field (canvas), the
 * egg numerals' crack cycle, the heading spotlight and pointer/tap input; the particle logo is a
 * separate unit (particle-logo.ts) driven from the same frame loop.
 */
import type { ParticleLogo } from './particle-logo'

const cl = (t: number, a = 0, b = 1) => (t < a ? a : t > b ? b : t)
const expoOut = (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t))
function hash(a: number, b: number) {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return v - Math.floor(v)
}

const EGG_PATH
  = 'M0,-23C11,-23 17,-6 17,6C17,17 9,23 0,23C-9,23 -17,17 -17,6C-17,-6 -11,-23 0,-23Z'
const TONES = [
  ['#F3D3B2', '#E2B48A', '#B9844F'],
  ['#E6B184', '#C98B5B', '#94572C'],
  ['#CF925F', '#A9693E', '#6E3D1C'],
]
type Rgb = [number, number, number]

/**
 * A design token as an [r, g, b] triple for the canvas: the browser resolves var()/color-mix()/oklch()
 * on a probe element, a 1×1 canvas turns the result into pixels. Falls back when anything is unknown.
 */
export function tokenRgb(root: Element, css: string, fallback: Rgb): Rgb {
  const probe = document.createElement('span')
  probe.style.color = css
  probe.style.display = 'none'
  root.append(probe)
  const computed = getComputedStyle(probe).color
  probe.remove()
  const px = document
    .createElement('canvas')
    .getContext('2d', { willReadFrequently: true })
  if (!computed || !px)
    return fallback
  px.fillStyle = '#010203'
  px.fillStyle = computed
  px.fillRect(0, 0, 1, 1)
  const [r, g, b] = px.getImageData(0, 0, 1, 1).data
  return r === 1 && g === 2 && b === 3 ? fallback : [r, g, b]
}
const rgbCss = ([r, g, b]: Rgb) => `rgb(${r},${g},${b})`

interface Egg {
  x: number
  y: number
  tone: number
  r: number
  vr: number
}
interface Wave {
  x: number
  y: number
  t: number
  amp: number
  speed: number
}

export function prefersStill(): boolean {
  return (
    typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export function startStatusEngine(
  root: HTMLElement,
  logo: ParticleLogo | null = null,
): () => void {
  const still = prefersStill()
  const cv = root.querySelector<HTMLCanvasElement>('.sp-field')
  const head = root.querySelector<HTMLElement>('.sp-heading')
  const ctx = cv?.getContext('2d')
  if (!cv || !head || !ctx)
    return () => {}

  let ring: Rgb = [49, 129, 57]
  const EGG = new Path2D(EGG_PATH)
  const ac = new AbortController()
  const on = { passive: true, signal: ac.signal } as const
  const timers = new Set<number>()
  const after = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.delete(id)
      fn()
    }, ms)
    timers.add(id)
    return id
  }

  /* ---------- background: a subtle egg field (loose clusters toward the edges) ---------- */
  let W = 0
  let H = 0
  let DPR = 1
  let c = 44
  let cw = 44
  let ch = 38
  let ew = 25
  let eh = 33
  let sprites: HTMLCanvasElement[] = []
  let shadow: HTMLCanvasElement | null = null
  let hollows: HTMLCanvasElement | null = null
  let field: Egg[] = []
  let waves: Wave[] = []
  const ripples: { x: number, y: number, t: number }[] = []
  const ptr = { x: -9999, y: -9999 }

  const sprite = (tone: number) => {
    const s = document.createElement('canvas')
    s.width = Math.ceil(ew * DPR)
    s.height = Math.ceil(eh * DPR)
    const x = s.getContext('2d')!
    x.setTransform(
      (DPR * ew) / 36,
      0,
      0,
      (DPR * eh) / 48,
      (ew * DPR) / 2,
      (eh * DPR) / 2,
    )
    const t = TONES[tone]
    const g = x.createRadialGradient(-5, -9, 1, -2, -4, 27)
    g.addColorStop(0, t[0])
    g.addColorStop(0.55, t[1])
    g.addColorStop(1, t[2])
    x.fillStyle = g
    x.fill(EGG)
    x.save()
    x.translate(-6, -9)
    x.rotate(-0.32)
    x.beginPath()
    x.ellipse(0, 0, 4.2, 7.5, 0, 0, Math.PI * 2)
    x.fillStyle = 'rgba(255,255,255,.32)'
    x.fill()
    x.restore()
    return s
  }
  const makeShadow = () => {
    const w = ew * 1.05
    const h = ew * 0.4
    const s = document.createElement('canvas')
    s.width = Math.ceil(w * DPR)
    s.height = Math.ceil(h * DPR)
    const x = s.getContext('2d')!
    x.scale(DPR, DPR)
    const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
    g.addColorStop(0, 'rgba(38,52,40,.26)')
    g.addColorStop(1, 'rgba(38,52,40,0)')
    x.translate(w / 2, h / 2)
    x.scale(1, h / w)
    x.translate(-w / 2, -w / 2)
    x.fillStyle = g
    x.fillRect(0, 0, w, w)
    return s
  }

  const layout = () => {
    W = cv.clientWidth
    H = cv.clientHeight
    if (!W || !H)
      return false
    DPR = Math.min(window.devicePixelRatio || 1, 2)
    cv.width = Math.round(W * DPR)
    cv.height = Math.round(H * DPR)
    c = cl(Math.min(W / 26, H / 15), 34, 54)
    cw = c
    ch = c * 0.86
    ew = c * 0.56
    eh = c * 0.74
    sprites = [0, 1, 2].map(sprite)
    shadow = makeShadow()
    const cells: {
      i: number
      j: number
      x: number
      y: number
      d: number
    }[] = []
    const nx = Math.ceil(W / 2 / cw) + 1
    const ny = Math.ceil(H / 2 / ch) + 1
    for (let j = -ny; j < ny; j++) {
      for (let i = -nx; i < nx; i++) {
        const x = W / 2 + (i + 0.5) * cw
        const y = H / 2 + (j + 0.5) * ch
        if (x < -cw || x > W + cw || y < -ch || y > H + ch)
          continue
        cells.push({
          i,
          j,
          x,
          y,
          d: Math.hypot((x - W / 2) / W, (y - H / 2) / H),
        })
      }
    }
    /* sparse: eggs sit in a few loose clusters, denser toward the corners */
    const filled = new Set<string>()
    field = []
    for (const q of cells) {
      const edge = cl((q.d - 0.3) / 0.32)
      const blob = hash(
        Math.floor((q.i + 200) / 4),
        Math.floor((q.j + 200) / 3),
      )
      if (!(blob < 0.26 && hash(q.i + 7, q.j + 3) < edge * 0.6))
        continue
      filled.add(`${q.i},${q.j}`)
      const h
        = 0.6 * hash(Math.floor(q.i / 3), Math.floor(q.j / 3))
          + 0.4 * hash(q.i + 51, q.j + 17)
      field.push({
        x: q.x,
        y: q.y,
        tone: h < 0.28 ? 0 : h < 0.74 ? 1 : 2,
        r: 0,
        vr: 0,
      })
    }
    /* faint hollows where the eggs sit, fading one cup around them */
    hollows = document.createElement('canvas')
    hollows.width = cv.width
    hollows.height = cv.height
    const b = hollows.getContext('2d')!
    b.scale(DPR, DPR)
    const cup = rgbCss(tokenRgb(root, 'var(--sp-cup)', [211, 218, 207]))
    const cup2 = rgbCss(tokenRgb(root, 'var(--sp-cup-2)', [188, 199, 184]))
    ring = tokenRgb(root, 'var(--brand)', [49, 129, 57])
    for (const q of cells) {
      let n = 9
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          if (filled.has(`${q.i + di},${q.j + dj}`))
            n = Math.min(n, Math.max(Math.abs(di), Math.abs(dj)))
        }
      }
      if (n > 1)
        continue
      const g = b.createRadialGradient(
        q.x,
        q.y - c * 0.05,
        c * 0.04,
        q.x,
        q.y + c * 0.02,
        c * 0.44,
      )
      g.addColorStop(0, cup2)
      g.addColorStop(1, cup)
      b.globalAlpha = n === 0 ? 0.26 : 0.1
      b.fillStyle = g
      b.beginPath()
      b.ellipse(
        q.x,
        q.y + c * 0.05,
        c * 0.38,
        c * 0.28,
        0,
        0,
        Math.PI * 2,
      )
      b.fill()
    }
    return true
  }

  const addWave = (x: number, y: number, amp: number, speed: number) =>
    waves.push({ x, y, t: performance.now(), amp, speed })
  const drawField = (now: number) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, cv.width, cv.height)
    if (!hollows || !shadow)
      return
    ctx.drawImage(hollows, 0, 0)
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0)
    waves = waves.filter(w => now - w.t < 6000)
    const R = c * 1.6
    for (const e of field) {
      /* wobble away from the pointer, spring back */
      const dx = e.x - ptr.x
      const dy = e.y - ptr.y
      let tr = 0
      if (dx < R && dx > -R && dy < R && dy > -R) {
        const d = Math.hypot(dx, dy)
        if (d < R)
          tr = cl(dx / (c * 0.7), -1, 1) * (1 - d / R) * 0.28
      }
      e.vr += (tr - e.r) * 0.12
      e.vr *= 0.8
      e.r += e.vr
      let hop = 0
      for (const w of waves) {
        const tt
          = now
            - w.t
            - (Math.hypot(e.x - w.x, e.y - w.y) / w.speed) * 1000
        if (tt > 0 && tt < 460)
          hop += Math.sin((Math.PI * tt) / 460) * w.amp
      }
      ctx.globalAlpha = 1 - cl(hop / (c * 0.9)) * 0.5
      ctx.drawImage(
        shadow,
        e.x - shadow.width / DPR / 2 + c * 0.04,
        e.y + c * 0.12,
        shadow.width / DPR,
        shadow.height / DPR,
      )
      ctx.globalAlpha = 1
      ctx.save()
      ctx.translate(e.x, e.y - hop + c * 0.2)
      ctx.rotate(e.r)
      ctx.drawImage(sprites[e.tone], -ew / 2, -eh, ew, eh)
      ctx.restore()
    }
    for (let k = ripples.length - 1; k >= 0; k--) {
      const q = ripples[k]
      const age = (now - q.t) / 1100
      if (age >= 1) {
        ripples.splice(k, 1)
        continue
      }
      const r = 6 + expoOut(age) * c * 3.2
      ctx.strokeStyle = `rgba(${ring.join(',')},${((1 - age) * 0.45).toFixed(3)})`
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.ellipse(q.x, q.y, r, r * 0.78, 0, 0, Math.PI * 2)
      ctx.stroke()
    }
  }

  /* ---------- egg numerals: each 0 cracks fast with a shiver and fine flakes, holds, fades, rests ---------- */
  const eggs = [...root.querySelectorAll<SVGElement>('.sp-mark .sp-egg')]
  const eggTimer = new Map<SVGElement, number>()
  const later = (g: SVGElement, fn: () => void, ms: number) => {
    const prev = eggTimer.get(g)
    if (prev !== undefined) {
      clearTimeout(prev)
      timers.delete(prev)
    }
    eggTimer.set(g, after(fn, ms))
  }
  const crack = (g: SVGElement) => {
    g.classList.remove('fading')
    g.classList.add('cracked')
    /* the crack sends a soft wave through the eggs in the background */
    const r = g.getBoundingClientRect()
    const m = cv.getBoundingClientRect()
    addWave(
      r.left + r.width / 2 - m.left,
      r.top + r.height / 2 - m.top,
      c * 0.16,
      700,
    )
    later(
      g,
      () => {
        /* snaps in ~0.5s, then held */
        g.classList.add('fading')
        later(
          g,
          () => {
            g.classList.remove('cracked', 'fading')
            later(g, () => crack(g), 4200 + Math.random() * 1800)
          },
          1700,
        )
      },
      4800,
    )
  }
  if (!still)
    eggs.forEach((g, k) => later(g, () => crack(g), 2400 + k * 900))
  else eggs.forEach(g => g.classList.add('cracked'))

  /* ---------- heading spotlight ---------- */
  let hW = 0
  let hH = 0
  let hx = 0
  let hy = 0
  let tx = 0
  let ty = 0
  let lastMove = -1e9
  let mRect = cv.getBoundingClientRect()
  let hRect = root.getBoundingClientRect()
  const measure = () => {
    mRect = cv.getBoundingClientRect()
    hRect = root.getBoundingClientRect()
    hW = head.offsetWidth
    hH = head.offsetHeight
  }

  /* ---------- input ---------- */
  window.addEventListener(
    'pointermove',
    (e) => {
      ptr.x = e.clientX - mRect.left
      ptr.y = e.clientY - mRect.top
      tx = cl((e.clientX - hRect.left) / hRect.width) * hW
      ty
        = hH
          * (0.5
            + (cl((e.clientY - hRect.top) / hRect.height) - 0.5) * 0.7)
      lastMove = performance.now()
    },
    on,
  )
  root.addEventListener(
    'pointerleave',
    () => {
      ptr.x = ptr.y = -9999
    },
    on,
  )
  root.addEventListener(
    'pointerdown',
    (e) => {
      if (
        still
        || e.button > 0
        || (e.target as Element).closest('a,button,canvas.sp-particles')
      ) {
        return
      }
      measure()
      const x = e.clientX - mRect.left
      const y = e.clientY - mRect.top
      addWave(x, y, c * 0.24, 900)
      ripples.push({ x, y, t: performance.now() })
    },
    on,
  )

  /* ---------- ambient loop (V2): a gentler wave from a random egg every 5–7 s, so the field keeps a
       quiet rhythm between cracks (and on pages without egg numerals) ---------- */
  let lastSweep = -1
  const ambient = () => {
    if (field.length) {
      const e = field[Math.floor(Math.random() * field.length)]
      addWave(e.x, e.y, c * 0.11, 520)
    }
    after(ambient, 5200 + Math.random() * 1800)
  }
  if (!still)
    after(ambient, 1800)

  /* ---------- loop ---------- */
  let running = false
  let last = 0
  let raf = 0
  let stopped = false
  const frame = (now: number) => {
    if (stopped || document.hidden) {
      running = false
      return
    }
    const n = last
      ? Math.max(1, Math.min(6, Math.round((now - last) / 16.7)))
      : 1
    last = now
    drawField(now)
    logo?.frame(now, n)
    /* the logo's shimmer sweep sends the same soft wave a cracking egg does (one per sweep) */
    const sw = logo?.sweep(now) ?? -1
    if (sw > lastSweep) {
      lastSweep = sw
      const p = root
        .querySelector('.sp-particles')
        ?.getBoundingClientRect()
      if (p) {
        addWave(
          p.left + p.width / 2 - mRect.left,
          p.top + p.height / 2 - mRect.top,
          c * 0.16,
          700,
        )
      }
    }
    /* spotlight: follows the pointer; drifts by itself when idle (touch, keyboard) */
    if (now - lastMove > 3200) {
      tx = hW * (0.5 + 0.44 * Math.sin(now / 1700))
      ty = hH * (0.5 + 0.18 * Math.sin(now / 1100))
    }
    hx += (tx - hx) * Math.min(1, 0.09 * n)
    hy += (ty - hy) * Math.min(1, 0.09 * n)
    head.style.setProperty('--mx', `${hx.toFixed(1)}px`)
    head.style.setProperty('--my', `${hy.toFixed(1)}px`)
    raf = requestAnimationFrame(frame)
  }
  const wake = () => {
    if (!running && !document.hidden && !stopped) {
      running = true
      last = 0
      raf = requestAnimationFrame(frame)
    }
  }
  document.addEventListener(
    'visibilitychange',
    () => {
      if (!document.hidden)
        wake()
    },
    { signal: ac.signal },
  )

  const refresh = () => {
    measure()
    hx = tx = hW * 0.82
    hy = ty = hH / 2
    layout()
    logo?.resize()
    if (still) {
      drawField(performance.now())
      logo?.still()
    }
  }
  let resizeTimer = 0
  window.addEventListener(
    'resize',
    () => {
      clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(refresh, 140)
    },
    on,
  )
  window.addEventListener('scroll', measure, { ...on, capture: true })
  /* the egg field reads its cup colours from tokens: redraw when the appearance flips */
  const themeWatch = new MutationObserver(refresh)
  themeWatch.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  })

  const start = () => {
    if (stopped)
      return
    refresh()
    /* force a style flush so the hidden start state is committed, then reveal.
           (not rAF: rAF never fires in a background tab, which would leave the text hidden) */
    void root.offsetWidth
    root.classList.add('ready')
    logo?.start()
    if (!still)
      wake()
  }
  if (document.fonts?.ready) {
    void Promise.race([
      document.fonts.ready,
      new Promise(r => after(() => r(null), 900)),
    ]).then(start)
  }
  else {
    start()
  }

  return () => {
    stopped = true
    cancelAnimationFrame(raf)
    clearTimeout(resizeTimer)
    timers.forEach(id => clearTimeout(id))
    timers.clear()
    themeWatch.disconnect()
    ac.abort()
    logo?.destroy()
  }
}
