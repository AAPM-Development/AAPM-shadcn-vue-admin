/**
 * A surface that changes colour: the banner that takes the colour of the chosen module, the panel that takes the
 * colour of its photo. Two stacked layers (`::before` holds what was, `::after` what comes) crossfade by opacity, so
 * no `background` is ever animated and the fade runs on the compositor.
 */
import { run as animate, DURATION, EASE, isCalm } from '../play'

type Stop = () => void
type Rgb = [number, number, number]

interface Fade { to: string, from: string, run?: Animation, settle?: () => void }
const fades = new WeakMap<HTMLElement, Fade>()

/** Leaves no empty `style=""` behind: the element is as it was found. */
export function unstyle(el: Element) {
  if (el.getAttribute('style') === '')
    el.removeAttribute('style')
}

let pixel: CanvasRenderingContext2D | null | undefined
function canvas(size: number): CanvasRenderingContext2D | null {
  try {
    const sheet = document.createElement('canvas')
    sheet.width = sheet.height = size
    return sheet.getContext('2d', { willReadFrequently: true })
  }
  catch {
    return null
  }
}

/** Any colour the browser can paint, as sRGB bytes. `undefined` where it cannot be read (no canvas, an unknown word). */
export function rgbOf(colour: string): Rgb | undefined {
  const plain = colour.match(/^rgba?\(\s*(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)/)
  if (plain)
    return [Number(plain[1]), Number(plain[2]), Number(plain[3])]
  const hex = colour.match(/^#([\da-f]{6})/i)?.[1] ?? colour.match(/^#([\da-f]{3})$/i)?.[1].replace(/./g, '$&$&')
  if (hex)
    return [0, 2, 4].map(at => Number.parseInt(hex.slice(at, at + 2), 16)) as Rgb
  if (!colour || colour.includes('var('))
    return undefined
  pixel = pixel === undefined ? canvas(1) : pixel
  if (!pixel)
    return undefined
  // An invalid colour leaves the fill as it was: paint a known one first, and tell the two apart by a second try.
  pixel.clearRect(0, 0, 1, 1)
  pixel.fillStyle = '#000'
  pixel.fillStyle = colour
  const first = pixel.fillStyle
  pixel.fillStyle = '#fff'
  pixel.fillStyle = colour
  if (first !== pixel.fillStyle)
    return undefined
  pixel.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = pixel.getImageData(0, 0, 1, 1).data
  return a ? [r!, g!, b!] : undefined
}

/** WCAG relative luminance, 0 (black) to 1 (white). */
export function luminance([r, g, b]: Rgb): number {
  const [x, y, z] = [r, g, b].map((v) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * x! + 0.7152 * y! + 0.0722 * z!
}

/** The ink that reads on a tone: white wins below a luminance of about 0.18, black above, each at 4.5:1 or more. */
export function inkOn(rgb: Rgb): 'light' | 'dark' {
  const l = luminance(rgb)
  return 1.05 / (l + 0.05) >= (l + 0.05) / 0.05 ? 'light' : 'dark'
}

function layer(el: HTMLElement, pseudo: '::before' | '::after', what: 'backgroundColor' | 'opacity') {
  try {
    return getComputedStyle(el, pseudo)[what]
  }
  catch {
    return ''
  }
}

/**
 * The crossfade both words share. `to` is a CSS colour, or `''` to give the surface back. Returns when the new
 * colour is fully there, or when a later call took over.
 */
export function crossfade(el: HTMLElement, to: string, ink: boolean): Promise<void> {
  const state = fades.get(el) ?? { to: '', from: '' }
  if (state.to === to && !state.run)
    return Promise.resolve()
  // What is on screen right now becomes the layer underneath. Half way through a fade that is a mix of both layers,
  // in the colour space the compositor blends in.
  let from = state.to || 'transparent'
  if (state.run) {
    const share = Number.parseFloat(layer(el, '::after', 'opacity'))
    const seen = Number.isFinite(share) ? Math.min(1, Math.max(0, share)) : 1
    if (seen < 1)
      from = `color-mix(in srgb, ${state.to || 'transparent'} ${(seen * 100).toFixed(1)}%, ${state.from || 'transparent'})`
    state.run.cancel()
    state.settle?.()
  }
  el.style.setProperty('--mw-tone-from', from)
  // One plain colour instead of a mix of mixes, however often the fade is interrupted.
  const flat = from.startsWith('color-mix') ? layer(el, '::before', 'backgroundColor') : ''
  if (flat && !flat.includes('var(')) {
    from = flat
    el.style.setProperty('--mw-tone-from', from)
  }
  el.style.setProperty('--mw-tone-to', to || 'transparent')
  if (ink) {
    const rgb = to ? rgbOf(layer(el, '::after', 'backgroundColor')) ?? rgbOf(to) : undefined
    if (rgb)
      el.dataset.mwInk = inkOn(rgb)
    else
      delete el.dataset.mwInk
  }

  const next: Fade = { to, from }
  fades.set(el, next)
  const rest = () => {
    if (fades.get(el) !== next)
      return
    next.run = undefined
    if (to) {
      // Both layers name the same colour again, so a theme switch moves them together.
      next.from = to
      el.style.setProperty('--mw-tone-from', to)
      return
    }
    fades.delete(el)
    el.style.removeProperty('--mw-tone-from')
    el.style.removeProperty('--mw-tone-to')
    unstyle(el)
  }
  // A colour is not a movement: calm mode keeps the crossfade and shortens it.
  const calm = isCalm()
  next.run = animate(el, { opacity: [0, 1] }, { duration: calm ? DURATION.reduced : DURATION.base, easing: calm ? 'linear' : EASE.out, pseudoElement: '::after' })
  if (!next.run) {
    rest()
    return Promise.resolve()
  }
  return new Promise<void>((resolve) => {
    next.settle = resolve
    void next.run!.finished.then(() => {
      rest()
      resolve()
    }, () => {})
  })
}

/** Ends a fade where it is and takes every trace of the word off the element. */
export function clearLayers(el: HTMLElement) {
  const state = fades.get(el)
  state?.run?.cancel()
  state?.settle?.()
  fades.delete(el)
  el.style.removeProperty('--mw-tone-from')
  el.style.removeProperty('--mw-tone-to')
  delete el.dataset.mwInk
  unstyle(el)
}

/**
 * The surface (`.mw-tone`) takes a tone: a token name (`--chart-2`) or any CSS colour. A second call during the first
 * continues from the mix on screen. The text keeps 4.5:1: `data-mw-ink="light" | "dark"` follows the tone's
 * luminance. `setTone(el, '')` fades the tone out and leaves the element as it was found.
 */
export function setTone(el: HTMLElement, tone: string): Promise<void> {
  const to = tone.trim()
  return crossfade(el, to.startsWith('--') ? `var(${to})` : to, true)
}

export interface AmbientOptions {
  /** Share of the photo's colour in the surface, 0 to 100. The rest is `--card`. Default 18. */
  share?: number
  /** Told the sampled colour (`rgb(r g b)`), or `null` when the photo could not be read. */
  onSample?: (colour: string | null) => void
}

/** The average colour of a picture, weighted by how opaque each pixel is. Throws on a cross-origin picture. */
export function averageOf(img: HTMLImageElement, size = 16): Rgb | undefined {
  const sheet = canvas(size)
  if (!sheet || !img.naturalWidth)
    return undefined
  sheet.drawImage(img, 0, 0, size, size)
  const { data } = sheet.getImageData(0, 0, size, size)
  let [r, g, b, weight] = [0, 0, 0, 0]
  for (let at = 0; at < data.length; at += 4) {
    const a = data[at + 3]! / 255
    r += data[at]! * a
    g += data[at + 1]! * a
    b += data[at + 2]! * a
    weight += a
  }
  return weight ? [Math.round(r / weight), Math.round(g / weight), Math.round(b / weight)] : undefined
}

/**
 * The surface behind a photo (`.mw-ambient`) takes the photo's average colour, softened toward `--card`, and
 * crossfades when the photo changes. The sample is taken once per loaded picture on a 16 px canvas and written to
 * `--mw-ambient` for the page to use. A picture that cannot be read (another origin without CORS) leaves the token
 * colour in place.
 */
export function ambientFrom(img: HTMLImageElement, surface: HTMLElement, { share = 18, onSample }: AmbientOptions = {}): Stop {
  let last = ''
  function sample() {
    let rgb: Rgb | undefined
    try {
      rgb = averageOf(img)
    }
    catch {
      rgb = undefined
    }
    const colour = rgb ? `rgb(${rgb.join(' ')})` : ''
    if (colour !== last) {
      last = colour
      if (colour)
        surface.style.setProperty('--mw-ambient', colour)
      else
        surface.style.removeProperty('--mw-ambient')
      // `--card` stays a token inside the mix, so the surface follows a theme switch without a new sample.
      void crossfade(surface, colour && `color-mix(in oklab, ${colour} ${Math.min(100, Math.max(0, share))}%, var(--card))`, false)
    }
    onSample?.(colour || null)
  }
  // `load` fires for every new `src`, also one set by a framework that re-rendered the tag.
  img.addEventListener('load', sample)
  if (img.complete && img.naturalWidth)
    sample()
  return () => {
    img.removeEventListener('load', sample)
    surface.style.removeProperty('--mw-ambient')
    clearLayers(surface)
  }
}
