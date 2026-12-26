/**
 * Words the hand drives. While the pointer is down the element follows it 1:1 (no easing, no lag); the
 * spring starts at release and takes over the speed of the finger. Pointer-only effects (magnetic, tilt,
 * spotlight, dock) attach on a fine pointer alone and never carry information.
 */
import { isCalm, play } from './play'
import { springAt, springDuration, SPRINGS } from './spring'

export type Stop = () => void

/** Resistance past an edge: the further you pull, the less it gives (the curve iOS uses). */
export function rubberband(over: number, size: number, give = 0.55): number {
  return size ? (Math.sign(over) * (1 - 1 / ((Math.abs(over) * give) / size + 1)) * size) : 0
}

/** Drives `apply(value)` from → to on a spring that starts with the given speed (px/s). */
export function release(from: number, to: number, velocity: number, apply: (v: number) => void, spring: keyof typeof SPRINGS = 'sheet'): { stop: Stop, finished: Promise<void> } {
  const s = SPRINGS[spring]
  const span = to - from
  let frame = 0
  let end: Stop = () => {}
  const finished = new Promise<void>((resolve) => {
    end = () => {
      cancelAnimationFrame(frame)
      resolve()
    }
    if (isCalm() || Math.abs(span) < 0.5) {
      apply(to)
      end()
      return
    }
    // Too much speed over a short way would fling it far past the target.
    const v = Math.max(-40, Math.min(40, velocity / span))
    const total = springDuration(s) * 1.15
    let begin = 0
    const step = (now: number) => {
      begin ||= now
      const t = now - begin
      if (t >= total) {
        apply(to)
        end()
        return
      }
      apply(from + span * springAt(s, t / 1000, v))
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
  })
  return { stop: () => end(), finished }
}

export interface DragOptions {
  axis: 'x' | 'y'
  /** Only a movement along the axis starts the drag, so the page still scrolls the other way. */
  onStart?: () => void
  onMove: (delta: number) => void
  /** `velocity` in px/s, `projected` where the finger would have coasted to. */
  onEnd: (delta: number, velocity: number, projected: number) => void
  handle?: HTMLElement
}

export function drag(el: HTMLElement, { axis, onStart, onMove, onEnd, handle = el }: DragOptions): Stop {
  let id = -1
  let active = false
  let origin = { x: 0, y: 0 }
  let trail: { t: number, p: number }[] = []
  const along = (e: PointerEvent) => (axis === 'x' ? e.clientX - origin.x : e.clientY - origin.y)
  const across = (e: PointerEvent) => (axis === 'x' ? e.clientY - origin.y : e.clientX - origin.x)
  handle.style.touchAction = axis === 'x' ? 'pan-y' : 'pan-x'
  const down = (e: PointerEvent) => {
    if (id !== -1 || (e.pointerType === 'mouse' && e.button !== 0))
      return
    id = e.pointerId
    origin = { x: e.clientX, y: e.clientY }
    trail = [{ t: e.timeStamp, p: 0 }]
    // Followed on the window: a quick flick is past a narrow handle before its first move arrives.
    follow(true)
  }
  const move = (e: PointerEvent) => {
    if (e.pointerId !== id)
      return
    const d = along(e)
    if (!active) {
      if (Math.abs(across(e)) > 10 && Math.abs(across(e)) > Math.abs(d)) {
        id = -1
        follow(false)
        return
      }
      if (Math.abs(d) < 6)
        return
      active = true
      handle.setPointerCapture?.(id)
      onStart?.()
    }
    trail.push({ t: e.timeStamp, p: d })
    trail = trail.filter(q => e.timeStamp - q.t < 90)
    onMove(d)
  }
  const up = (e: PointerEvent) => {
    if (e.pointerId !== id)
      return
    id = -1
    follow(false)
    if (!active)
      return
    active = false
    const d = along(e)
    const first = trail[0]!
    const v = e.timeStamp > first.t ? ((d - first.p) / (e.timeStamp - first.t)) * 1000 : 0
    onEnd(d, v, d + v * 0.18)
    // The click that follows a drag is not a click on what is under the finger.
    const swallow = (c: Event) => {
      c.stopPropagation()
      c.preventDefault()
    }
    handle.addEventListener('click', swallow, { capture: true, once: true })
    setTimeout(() => handle.removeEventListener('click', swallow, { capture: true }), 0)
  }
  function follow(on: boolean) {
    for (const [name, fn] of [['pointermove', move], ['pointerup', up], ['pointercancel', up]] as const) {
      if (on)
        window.addEventListener(name, fn)
      else
        window.removeEventListener(name, fn)
    }
  }
  handle.addEventListener('pointerdown', down)
  return () => {
    handle.removeEventListener('pointerdown', down)
    follow(false)
    id = -1
    active = false
  }
}

/** Swipe a row left to uncover the actions behind it. The same actions must stay reachable by button. */
export function swipeRow(row: HTMLElement, options: { width: number, onToggle?: (open: boolean) => void }) {
  let at = 0
  let start = 0
  let run: Stop = () => {}
  const set = (v: number) => {
    at = v
    row.style.transform = v ? `translateX(${v}px)` : ''
  }
  const settle = (open: boolean, velocity = 0) => {
    run()
    run = release(at, open ? -options.width : 0, velocity, set, 'sheet').stop
    options.onToggle?.(open)
  }
  const stop = drag(row, {
    axis: 'x',
    onStart: () => {
      run()
      start = at
    },
    onMove: (d) => {
      const x = start + d
      set(x > 0 ? rubberband(x, 120) : x < -options.width ? -options.width + rubberband(x + options.width, 120) : x)
    },
    onEnd: (_, v, projected) => settle(start + projected < -options.width / 2, v),
  })
  return { open: () => settle(true), close: () => settle(false), stop: () => {
    run()
    stop()
    set(0)
  } }
}

/** Throw a card or toast sideways to dismiss it; short of a third of its width it springs back. */
export function swipeDismiss(el: HTMLElement, onDismiss: () => void): Stop {
  let run: Stop = () => {}
  const set = (x: number) => {
    el.style.transform = x ? `translateX(${x}px)` : ''
    el.style.opacity = x ? String(Math.max(0, 1 - Math.abs(x) / (el.offsetWidth || 1))) : ''
  }
  return drag(el, {
    axis: 'x',
    onStart: () => run(),
    onMove: set,
    onEnd: (d, v, projected) => {
      if (Math.abs(projected) < el.offsetWidth / 3) {
        run = release(d, 0, v, set, 'snap').stop
        return
      }
      const away = release(d, Math.sign(projected) * el.offsetWidth * 1.05, v, set, 'sheet')
      run = away.stop
      void away.finished.then(onDismiss)
    },
  })
}

const fine = () => typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches

/** One pointer listener, at most one write per frame. */
function follow(el: HTMLElement, onMove: (e: PointerEvent, box: DOMRect) => void, onLeave: () => void): Stop {
  if (!fine() || isCalm())
    return () => {}
  let frame = 0
  let box: DOMRect | undefined
  let latest: PointerEvent
  const enter = () => (box = el.getBoundingClientRect())
  const move = (e: PointerEvent) => {
    latest = e
    frame ||= requestAnimationFrame(() => {
      frame = 0
      onMove(latest, box ??= el.getBoundingClientRect())
    })
  }
  const leave = () => {
    cancelAnimationFrame(frame)
    frame = 0
    box = undefined
    onLeave()
  }
  el.addEventListener('pointerenter', enter)
  el.addEventListener('pointermove', move, { passive: true })
  el.addEventListener('pointerleave', leave)
  return () => {
    leave()
    el.removeEventListener('pointerenter', enter)
    el.removeEventListener('pointermove', move)
    el.removeEventListener('pointerleave', leave)
  }
}

/** Returns to rest from the transform on screen. */
function home(el: HTMLElement) {
  const now = getComputedStyle(el).transform
  el.style.transform = ''
  if (now && now !== 'none')
    play(el, { transform: [now, 'none'] }, { spring: 'settle' })
}

/** Leans a few pixels toward the pointer. One primary action per screen, never in a toolbar. */
export function magnetic(el: HTMLElement, pull = 0.22): Stop {
  return follow(el, (e, b) => {
    el.style.transform = `translate(${(e.clientX - b.left - b.width / 2) * pull}px, ${(e.clientY - b.top - b.height / 2) * pull}px)`
  }, () => home(el))
}

/** Tilts a card toward the pointer, 6 degrees at most; `--mw-x/--mw-y` place the highlight. */
export function tilt(el: HTMLElement, degrees = 6): Stop {
  return follow(el, (e, b) => {
    const x = (e.clientX - b.left) / b.width
    const y = (e.clientY - b.top) / b.height
    el.style.transform = `perspective(800px) rotateX(${(0.5 - y) * degrees * 2}deg) rotateY(${(x - 0.5) * degrees * 2}deg)`
    el.style.setProperty('--mw-x', `${x * 100}%`)
    el.style.setProperty('--mw-y', `${y * 100}%`)
  }, () => home(el))
}

/** Lights the border and surface under the pointer (CSS: `.mw-spotlight`). */
export function spotlight(el: HTMLElement): Stop {
  return follow(el, (e, b) => {
    el.style.setProperty('--mw-x', `${e.clientX - b.left}px`)
    el.style.setProperty('--mw-y', `${e.clientY - b.top}px`)
  }, () => {})
}

/** Icons swell with the distance to the pointer. Their slots keep their size, so nothing slides away. */
export function dock(bar: HTMLElement, options: { grow?: number, reach?: number } = {}): Stop {
  const { grow = 0.45, reach = 72 } = options
  const items = () => [...bar.children] as HTMLElement[]
  return follow(bar, (e) => {
    for (const item of items()) {
      const mid = item.offsetLeft + item.offsetWidth / 2 + bar.getBoundingClientRect().left - bar.scrollLeft
      const near = Math.exp(-(((e.clientX - mid) / reach) ** 2) * 2)
      item.style.transform = `translateY(${-near * 8}px) scale(${1 + near * grow})`
    }
  }, () => items().forEach(home))
}
