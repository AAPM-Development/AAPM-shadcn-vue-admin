/**
 * A quiet dotted backdrop (`.mw-dots`) whose dots brighten near the pointer. The script only says where the pointer
 * is: `--mw-x` / `--mw-y`, written once per frame and only while a mouse or a pen is over the element. Touch and calm
 * mode get the plain grid, which is the whole word without the script as well.
 */
import { isCalm } from '../play'
import { unstyle } from './tone'

type Stop = () => void

export function dotGrid(el: HTMLElement): Stop {
  let frame = 0
  let over = false
  let latest: PointerEvent | undefined
  let fade: ReturnType<typeof setTimeout> | undefined
  const write = () => {
    frame = 0
    if (!over || !latest)
      return
    // Measured per frame: the page may have scrolled under a pointer that stood still.
    const box = el.getBoundingClientRect()
    el.style.setProperty('--mw-x', `${Math.round(latest.clientX - box.left)}px`)
    el.style.setProperty('--mw-y', `${Math.round(latest.clientY - box.top)}px`)
  }
  const forget = () => {
    el.style.removeProperty('--mw-x')
    el.style.removeProperty('--mw-y')
    unstyle(el)
  }
  const move = (e: PointerEvent) => {
    if (e.pointerType === 'touch' || isCalm())
      return
    latest = e
    if (!over) {
      over = true
      clearTimeout(fade)
      write()
      el.dataset.mwNear = ''
      return
    }
    frame ||= requestAnimationFrame(write)
  }
  const leave = () => {
    if (!over)
      return
    over = false
    cancelAnimationFrame(frame)
    frame = 0
    delete el.dataset.mwNear
    // The light fades where it was last seen, then the place is forgotten.
    clearTimeout(fade)
    fade = setTimeout(forget, 260)
  }
  el.addEventListener('pointerenter', move)
  el.addEventListener('pointermove', move, { passive: true })
  el.addEventListener('pointerleave', leave)
  el.addEventListener('pointercancel', leave)
  return () => {
    el.removeEventListener('pointerenter', move)
    el.removeEventListener('pointermove', move)
    el.removeEventListener('pointerleave', leave)
    el.removeEventListener('pointercancel', leave)
    cancelAnimationFrame(frame)
    clearTimeout(fade)
    over = false
    delete el.dataset.mwNear
    forget()
  }
}
