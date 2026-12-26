/**
 * Zoom: a thumbnail becomes the full picture in the middle of a dimmed page, and returns to its place. It is the same
 * picture all the way (one uniform scale and an opening clip), so a cropped thumbnail does not stretch on its way.
 */
import { GLYPHS } from './glyphs'
import { DURATION, play } from './play'

export type Stop = () => void
interface Box { x: number, y: number, w: number, h: number }

export interface ZoomOptions {
  /** Room kept free around the picture, in px. */
  margin?: number
  /** The name of the close button. */
  close?: string
}

/**
 * Click, Enter or Space opens; a click anywhere, Escape, scrolling or resizing closes, and the focus returns to the
 * thumbnail. `data-zoom-src` names a larger file that replaces the picture once it has loaded.
 */
export function zoom(img: HTMLImageElement, { margin = 24, close = 'Tutup' }: ZoomOptions = {}): Stop {
  if (typeof HTMLDialogElement === 'undefined' || typeof HTMLDialogElement.prototype.showModal !== 'function')
    return () => {}
  /** The picture is the button, unless it already stands in one. */
  const own = !img.closest('a, button')
  if (own) {
    img.tabIndex = 0
    img.setAttribute('role', 'button')
    img.setAttribute('aria-haspopup', 'dialog')
  }
  img.classList.add('mw-zoomable')
  let layer: HTMLDialogElement | undefined
  let closing = false
  let to: Box = { x: 0, y: 0, w: 0, h: 0 }

  function fit(): Box {
    const ratio = img.naturalHeight / img.naturalWidth || img.height / img.width || 1
    const most = Number(img.dataset.zoomWidth) || (img.dataset.zoomSrc ? Infinity : img.naturalWidth || Infinity)
    const w = Math.max(1, Math.min(most, innerWidth - margin * 2, (innerHeight - margin * 2) / ratio))
    return { x: (innerWidth - w) / 2, y: (innerHeight - w * ratio) / 2, w, h: w * ratio }
  }
  /** The full picture, shown as the thumbnail shows it: scaled to cover its box, cut to its edges. */
  function pose(box: DOMRect, radius: number) {
    const s = Math.max(box.width / to.w, box.height / to.h)
    const x = Math.max(0, (to.w - box.width / s) / 2)
    const y = Math.max(0, (to.h - box.height / s) / 2)
    return {
      transform: `translate(${box.left + box.width / 2 - (to.x + to.w / 2)}px, ${box.top + box.height / 2 - (to.y + to.h / 2)}px) scale(${s})`,
      clipPath: `inset(${y}px ${x}px round ${radius / s}px)`,
    }
  }
  const FULL = { transform: 'none', clipPath: 'inset(0px round 8px)' }
  /**
   * One picture on screen, not two. Hidden and shown without a transition: a page that gives everything one (the usual
   * reduced-motion reset does) would still have the thumbnail hidden, and so unfocusable, when the focus comes back.
   */
  const ownTransition = img.style.transition
  function hide(on: boolean) {
    img.style.transition = 'none'
    img.style.visibility = on ? 'hidden' : ''
    if (!on)
      requestAnimationFrame(() => !layer && (img.style.transition = ownTransition))
  }
  const radius = () => Number.parseFloat(getComputedStyle(img).borderTopLeftRadius) || 0

  async function shut() {
    if (!layer || closing)
      return
    closing = true
    removeEventListener('scroll', shut, true)
    removeEventListener('resize', shut)
    const [shade, copy] = layer.children as unknown as [HTMLElement, HTMLElement]
    await Promise.all([
      play(shade, { opacity: [1, 0] }, { duration: DURATION.base, ease: 'exit', calm: 'out', fill: 'forwards' }).finished,
      play(copy, [FULL, pose(img.getBoundingClientRect(), radius())], { duration: DURATION.base, ease: 'through', calm: 'out', fill: 'forwards' }).finished,
    ])
    const inside = layer.contains(document.activeElement)
    const dialog = layer
    layer = undefined
    hide(false)
    dialog.close() // the browser hands the focus back to what opened the dialog
    dialog.remove()
    closing = false
    if (inside || document.activeElement === document.body)
      (img.closest<HTMLElement>('a, button') ?? img).focus({ preventScroll: true })
  }

  function open() {
    if (layer || !img.isConnected)
      return
    const from = img.getBoundingClientRect()
    to = fit()
    layer = document.createElement('dialog')
    layer.className = 'mw-zoom'
    layer.setAttribute('aria-label', img.alt || 'Foto')
    const shade = document.createElement('div')
    shade.className = 'mw-zoom-shade'
    const copy = new Image()
    copy.src = img.currentSrc || img.src
    copy.alt = img.alt
    copy.style.cssText = `left:${to.x}px;top:${to.y}px;width:${to.w}px;height:${to.h}px`
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'mw-zoom-close'
    button.setAttribute('aria-label', close)
    button.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="${GLYPHS.close}"/></svg>`
    layer.append(shade, copy, button)
    document.body.append(layer)
    layer.showModal()
    hide(true)
    play(shade, { opacity: [0, 1] }, { duration: DURATION.base, calm: 'in' })
    play(copy, [pose(from, radius()), FULL], { spring: 'settle', calm: 'in' })
    const big = img.dataset.zoomSrc
    if (big) {
      const full = new Image()
      full.src = big
      void full.decode?.().then(() => layer?.contains(copy) && (copy.src = big), () => {})
    }
    layer.addEventListener('click', shut)
    layer.addEventListener('cancel', (e) => {
      e.preventDefault() // Escape closes through the same way back
      void shut()
    })
    addEventListener('scroll', shut, { capture: true, passive: true })
    addEventListener('resize', shut)
  }

  const key = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      open()
    }
  }
  img.addEventListener('click', open)
  if (own)
    img.addEventListener('keydown', key)
  return () => {
    img.removeEventListener('click', open)
    img.removeEventListener('keydown', key)
    removeEventListener('scroll', shut, true)
    removeEventListener('resize', shut)
    layer?.remove()
    layer = undefined
    img.style.visibility = ''
    img.style.transition = ownTransition
    img.classList.remove('mw-zoomable')
    if (own) {
      img.removeAttribute('tabindex')
      img.removeAttribute('role')
      img.removeAttribute('aria-haspopup')
    }
  }
}
