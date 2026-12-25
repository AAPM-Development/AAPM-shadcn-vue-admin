/**
 * The AAPM ribbon: one strip of silk in the logo's colours behind a sign-in card. The same ribbon as the
 * ERP sign-in (auth-wave.js), AAPM App (pita.js) and app.aapm.co.id, in one module without a framework or
 * library, so every web stack draws it: `mountRibbon(canvas)`.
 *
 * It unrolls once, then drifts and leans a little toward the pointer. While `busy` it flows faster and light
 * runs along it: the wait is shown by the page itself, not by a second loader.
 *
 * Decoration only. Without WebGL the ground stays plain. It stands still under reduced motion, with
 * `<html data-aapm-animation="off">`, when paused, off screen or in a hidden tab, and falls asleep when nobody
 * touches the page. A slow machine gets a smaller picture first, then a still one.
 */
const VERTEX = `
attribute vec2 a; // x: along the ribbon 0..1, y: across it -1..1
uniform float t, aspect; uniform vec2 lean;
varying vec2 at; varying float turn;
vec2 path(float u, float w) {
  vec2 p0 = vec2(-1.3 * w, -.62), p1 = vec2(-.45 * w, -1.5), p2 = vec2(.2 * w, 1.35), p3 = vec2(1.35 * w, .5);
  float k = 1. - u;
  vec2 p = k*k*k*p0 + 3.*k*k*u*p1 + 3.*k*u*u*p2 + u*u*u*p3;
  return p + vec2(0., .05 * sin(u * 5. + t * .32)) + lean * (.35 + .65 * sin(u * 3.1416)) * .07;
}
void main() {
  float u = a.x, v = a.y;
  // Both cut ends stay outside the frame. A narrow screen fits the whole curve instead of bending it tighter.
  float w = max(aspect, 1.5);
  vec2 p = path(u, w), d = normalize(path(u + .004, w) - path(u - .004, w)), n = vec2(-d.y, d.x);
  turn = -.75 + 3.5 * u + .34 * sin(u * 4.2 - t * .26) + .3 * v * sin(u * 3.4 + t * .19);
  float width = (.50 + .16 * sin(u * 3.6 + .7 + t * .15)) * mix(.72, 1., smoothstep(.5, 1.6, aspect));
  p += n * v * width * cos(turn);
  p += d * v * width * .32 * sin(turn);
  p += n * .035 * sin(v * 2.6 + u * 7. + t * .4);
  at = vec2(u, v);
  gl_Position = vec4(p.x / w, p.y, 0., 1.);
}
`
const FRAGMENT = `
precision highp float;
varying vec2 at; varying float turn;
uniform float t, shown, dark, own, rush, head; uniform vec3 tone;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
vec3 brand(float s) {
  vec3 mist = vec3(.80,.94,.82), leaf = vec3(.36,.73,.42), pine = vec3(.12,.46,.22), lime = vec3(.62,.80,.36), gold = vec3(.98,.79,.36), sun = vec3(.93,.52,.27);
  vec3 c = mix(mist, leaf, smoothstep(.02, .3, s));
  c = mix(c, pine, smoothstep(.28, .52, s));
  c = mix(c, lime, smoothstep(.55, .74, s));
  c = mix(c, gold, smoothstep(.72, .87, s));
  return mix(c, sun, smoothstep(.88, 1.02, s));
}
// Light to deep to light, like the brand ramp, from the colour of one app.
vec3 single(float s) {
  vec3 c = mix(mix(tone, vec3(1.), .72), tone, smoothstep(.02, .36, s));
  c = mix(c, tone * .56, smoothstep(.3, .56, s));
  c = mix(c, tone, smoothstep(.58, .78, s));
  return mix(c, mix(tone, vec3(1.), .5), smoothstep(.8, 1.02, s));
}
void main() {
  float u = at.x, v = at.y;
  float s = v * .5 + .5 + .13 * sin(u * 5.2 + t * .21) - .06;
  // Silk: fibres along the length, in two sizes.
  float fibre = noise(vec2(v * 26. + u * 3., u * 2.2)) * .6 + noise(vec2(v * 95. + u * 6., u * 4.)) * .4;
  float where = s + (fibre - .5) * .10;
  vec3 c = mix(brand(where), single(where), own);
  float light = cos(turn + v * .55);
  c = mix(c * .80, c, smoothstep(-.35, .45, abs(light)));
  c = mix(c, vec3(1.), pow(max(0., cos(turn - .55 + v * .8)), 18.) * .34);
  // The wait: light with a clear front and a long tail, carried by the fibres.
  float ahead = u - head + (fibre - .5) * .05;
  c = mix(c, vec3(1.), exp(-ahead * ahead * (ahead > 0. ? 420. : 26.)) * rush * (.34 + .3 * fibre));
  c += (fibre - .5) * .07;
  c += (hash(gl_FragCoord.xy) - .5) * .035;
  c = mix(c, c * vec3(.62,.74,.66), dark);
  float alpha = smoothstep(-1., -.35, v) * smoothstep(1., .965, v);
  alpha *= smoothstep(shown, shown - .22, u) * mix(.96, .82, dark);
  gl_FragColor = vec4(clamp(c, 0., 1.) * alpha, alpha);
}
`

const UNIFORMS = ['t', 'aspect', 'lean', 'shown', 'dark', 'own', 'tone', 'rush', 'head'] as const
type Rgb = [number, number, number]

/** Seconds the light needs from one end of the ribbon to the other, tail included. */
const LAP = 1.7
const LAP_FROM = -0.15
const LAP_TO = 1.65
/** How much faster the silk flows while the page waits. */
const HURRY = 3.4

/** `moving`, `resting` (asleep until the page is touched), `still` (paused, reduced or too slow), `none` (no WebGL). */
export type RibbonState = 'moving' | 'resting' | 'still' | 'none'

export interface RibbonOptions {
  /** One app's colour instead of the brand's: any CSS colour, or the name of a token (`--chart-3`). */
  tone?: string | null
  onState?: (state: RibbonState) => void
}

export interface Ribbon {
  pause: (on: boolean) => void
  busy: (on: boolean) => void
  /** Glides to another app's colour; null returns to the brand. */
  wear: (tone: string | null) => void
  stop: () => void
}

const NOTHING: Ribbon = { pause() {}, busy() {}, wear() {}, stop() {} }

/** Any CSS colour as RGB, softened: the ribbon fills the screen, so the full tone would shout. */
function readTone(canvas: HTMLElement, tone: string): Rgb | null {
  const color = tone.startsWith('--') ? getComputedStyle(canvas).getPropertyValue(tone).trim() : tone
  const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d')
  if (!pen || !color)
    return null
  pen.fillStyle = color
  pen.fillStyle = `oklch(from ${color} calc(l * 0.9) calc(c * 0.66) h)` // ignored by a browser that cannot read it
  pen.fillRect(0, 0, 1, 1)
  const [r, g, b] = pen.getImageData(0, 0, 1, 1).data
  return [r! / 255, g! / 255, b! / 255]
}

function build(gl: WebGLRenderingContext, strip: Float32Array) {
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    return null
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, strip, gl.STATIC_DRAW)
  const corner = gl.getAttribLocation(program, 'a')
  gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  return Object.fromEntries(UNIFORMS.map(name => [name, gl.getUniformLocation(program, name)])) as Record<typeof UNIFORMS[number], WebGLUniformLocation | null>
}

function mesh(long: number, wide: number) {
  const points: number[] = []
  for (let i = 0; i < long; i++) {
    for (let j = 0; j <= wide; j++) {
      const across = (j / wide) * 2 - 1
      points.push(i / long, across, (i + 1) / long, across)
    }
    points.push((i + 1) / long, 1, (i + 1) / long, -1) // joins the next row without drawing
  }
  return new Float32Array(points)
}

/** The next page with a ribbon goes on where this one stopped, for a minute; it does not unroll again. */
const KEEP = 'aapm-ribbon'
function recall(): number | null {
  try {
    const kept = JSON.parse(sessionStorage.getItem(KEEP) ?? 'null')
    return kept && Date.now() - kept.at < 60_000 && Number.isFinite(kept.clock) ? kept.clock : null
  }
  catch {
    return null
  }
}
function remember(clock: number) {
  try {
    sessionStorage.setItem(KEEP, JSON.stringify({ clock, at: Date.now() }))
  }
  catch { /* storage blocked: the next page unrolls it again */ }
}

export function mountRibbon(canvas: HTMLCanvasElement, options: RibbonOptions = {}): Ribbon {
  let state: RibbonState | undefined
  const say = (next: RibbonState) => {
    if (next === state)
      return
    state = canvas.dataset.ribbon = next
    options.onState?.(next)
  }
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' }) as WebGLRenderingContext | null
  const lite = (navigator.hardwareConcurrency || 8) <= 4
  const strip = lite ? mesh(96, 16) : mesh(150, 24)
  const at = gl && build(gl, strip)
  if (!gl || !at) {
    say('none')
    return NOTHING
  }

  const REST = lite ? 7000 : 15000 // ms without a touch before it falls asleep
  const PIXELS = lite ? 600_000 : 1_200_000 // the silk is soft: more pixels cost more and show nothing
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const root = document.documentElement
  const kept = recall()

  let clock = kept ?? 6
  let opened = kept === null ? 0 : 1
  let pace = 1
  let rush = 0
  let head = LAP_FROM
  let own = 0
  let tone: Rgb = [0.36, 0.73, 0.42]
  let nextTone = tone
  const lean = [0, 0] as [number, number]
  let pull = [0, 0] as [number, number]

  let paused = false
  let waiting = false
  let worn = false
  let onScreen = true
  let weak = false
  let detail = 1
  let touched = performance.now()

  let timer = 0
  let request = 0
  let last = 0
  let seen = 0
  let late = 0

  function draw() {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight]
    const scale = Math.min(1, Math.sqrt(PIXELS / Math.max(1, w * h))) * detail
    const [width, height] = [Math.round(w * scale), Math.round(h * scale)]
    if (!width || !height)
      return
    if (canvas.width !== width || canvas.height !== height)
      Object.assign(canvas, { width, height })
    gl!.viewport(0, 0, width, height)
    gl!.clear(gl!.COLOR_BUFFER_BIT)
    gl!.uniform1f(at!.t, clock)
    gl!.uniform1f(at!.aspect, width / height)
    gl!.uniform2f(at!.lean, ...lean)
    gl!.uniform1f(at!.shown, (1 - (1 - opened) ** 3) * 1.25)
    gl!.uniform1f(at!.dark, getComputedStyle(canvas).colorScheme.includes('dark') ? 1 : 0)
    gl!.uniform1f(at!.own, own)
    gl!.uniform3f(at!.tone, ...tone)
    gl!.uniform1f(at!.rush, rush)
    gl!.uniform1f(at!.head, head)
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, strip.length / 2)
  }

  const running = () => timer !== 0 || request !== 0
  const mayMove = () => !paused && !weak && onScreen && !document.hidden && !calm.matches && root.dataset.aapmAnimation !== 'off'

  /** After the page's own first moments: one late picture in three means the machine is struggling. */
  function keepsUp(gap: number) {
    if (!gap || ++seen <= 10)
      return true
    if (gap > (lite ? 84 : 62))
      late++
    if (seen < 40)
      return true
    const slow = late > 10
    seen = 10
    late = 0
    if (slow && detail < 1)
      return false
    if (slow)
      detail = 0.55
    return true
  }

  function frame(now: number) {
    request = 0
    const gap = last ? now - last : 0
    last = now
    if (!keepsUp(gap)) {
      weak = true
      sync()
      return
    }
    const step = Math.min(gap / 1000, 0.1)
    const ease = (rate: number) => Math.min(1, step * rate)
    if (waiting)
      touched = now
    const goal = waiting ? HURRY : now - touched < REST ? 1 : 0
    pace += (goal - pace) * ease(waiting ? 4 : 1.5)
    clock += step * pace
    opened = Math.min(1, opened + step / 1.8)
    rush += ((waiting ? 1 : 0) - rush) * ease(5)
    // The light finishes its lap before it leaves, so a short wait never cuts it in half.
    if (rush > 0.01) {
      head += (step * (LAP_TO - LAP_FROM)) / LAP
      if (head > LAP_TO)
        head = LAP_FROM
    }
    lean.forEach((n, i) => (lean[i] = n + (pull[i]! - n) * ease(2.2)))
    own += ((worn ? 1 : 0) - own) * ease(5)
    tone = tone.map((n, i) => n + (nextTone[i]! - n) * ease(5)) as Rgb
    draw()
    if (pace < 0.01)
      say('resting')
    else
      queue()
  }

  /** Asleep between pictures: a 144 Hz screen would otherwise wake the page five times for each one drawn. */
  function queue() {
    timer = window.setTimeout(() => {
      timer = 0
      request = requestAnimationFrame(frame)
    }, lite ? 42 : 24)
  }
  function halt() {
    clearTimeout(timer)
    cancelAnimationFrame(request)
    timer = request = 0
  }
  function sync() {
    if (mayMove()) {
      say('moving')
      if (!running()) {
        last = 0
        queue()
      }
      return
    }
    halt()
    opened = 1
    rush = 0
    own = worn ? 1 : 0
    tone = nextTone
    draw()
    say('still')
  }
  function wake() {
    touched = performance.now()
    if (state === 'resting' && mayMove()) {
      pace = Math.max(pace, 0.02)
      sync()
    }
  }

  const gone = new AbortController()
  const on = (target: EventTarget, name: string, run: (event: any) => void) => target.addEventListener(name, run, { passive: true, signal: gone.signal })
  on(window, 'keydown', wake)
  on(window, 'pointerdown', wake)
  on(window, 'pointermove', (event: PointerEvent) => {
    wake()
    if (event.pointerType === 'mouse')
      pull = [(event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2]
  })
  on(window, 'pagehide', () => remember(clock))
  on(document, 'visibilitychange', sync)
  on(calm, 'change', sync)
  on(canvas, 'webglcontextlost', () => {
    halt()
    weak = true
    say('none')
  })
  const size = new ResizeObserver(() => draw())
  size.observe(canvas)
  const view = new IntersectionObserver(([entry]) => {
    onScreen = entry!.isIntersecting
    sync()
  })
  view.observe(canvas)
  // Light, dark and the animation switch are attributes of the page in every AAPM stack.
  const look = new MutationObserver(() => {
    sync()
    if (!running())
      draw()
  })
  look.observe(root, { attributes: true, attributeFilter: ['class', 'data-theme', 'data-bs-theme', 'data-aapm-animation'] })

  function wear(color: string | null) {
    const rgb = color ? readTone(canvas, color) : null
    worn = !!rgb
    if (rgb) {
      nextTone = rgb
      if (own < 0.02)
        tone = rgb
    }
    if (state === 'resting')
      wake()
    else if (state === 'still')
      sync()
  }

  if (options.tone) {
    wear(options.tone)
    own = worn ? 1 : 0 // opens in its colour, does not change into it
  }
  sync()

  return {
    pause(flag) {
      paused = flag
      sync()
    },
    busy(flag) {
      if (flag && !waiting && rush < 0.01)
        head = LAP_FROM
      waiting = flag
      if (flag)
        wake()
    },
    wear,
    stop() {
      remember(clock)
      halt()
      gone.abort()
      size.disconnect()
      view.disconnect()
      look.disconnect()
      // A canvas still in the page may be mounted again (React StrictMode): only one that left gives its context back.
      setTimeout(() => canvas.isConnected || gl.getExtension('WEBGL_lose_context')?.loseContext())
    },
  }
}
