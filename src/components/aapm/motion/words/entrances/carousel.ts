import { isCalm } from '../play'
import { marker } from '../wayfinding/shared'

type Stop = () => void

export interface CarouselOptions {
  /** "Ke gambar 2" */
  go?: (index: number) => string
  /** "2 dari 5" */
  position?: (index: number, count: number) => string
  onChange?: (index: number) => void
}

/**
 * Slides in a scroll-snap track (`[data-mw-track]`), for plain HTML. Swiping is the browser's own scrolling; the word
 * adds what is around it: `[data-mw-prev]` and `[data-mw-next]`, one dot per slide that follows the scroll position,
 * the arrow keys, and names for a screen reader. It never moves by itself.
 */
export function carousel(root: HTMLElement, options: CarouselOptions = {}): Stop {
  const go = options.go ?? (index => `Ke gambar ${index}`)
  const position = options.position ?? ((index, count) => `${index} dari ${count}`)
  const track = root.querySelector<HTMLElement>('[data-mw-track]')
  if (!track)
    return () => {}
  const marks = marker()
  const dots = document.createElement('div')
  dots.className = 'mw-carousel-dots'
  let at = -1
  let frame = 0
  const slides = () => [...track.children] as HTMLElement[]
  const button = (name: string) => root.querySelector<HTMLButtonElement>(`[data-mw-${name}]`)

  function to(index: number) {
    const slide = slides()[Math.max(0, Math.min(index, slides().length - 1))]
    if (slide)
      track!.scrollTo({ left: slide.offsetLeft - slides()[0]!.offsetLeft, behavior: isCalm() ? 'auto' : 'smooth' })
  }
  function read() {
    frame = 0
    const all = slides()
    const first = all[0]?.offsetLeft ?? 0
    let near = 0
    all.forEach((slide, i) => {
      if (Math.abs(slide.offsetLeft - first - track!.scrollLeft) < Math.abs(all[near]!.offsetLeft - first - track!.scrollLeft))
        near = i
    })
    // The end of the track is the last slide, also when several fit at once.
    if (track!.scrollLeft > 0 && track!.scrollLeft >= track!.scrollWidth - track!.clientWidth - 1)
      near = all.length - 1
    if (near === at)
      return
    const was = at
    at = near
    ;[...dots.children].forEach((dot, i) => i === at ? dot.setAttribute('aria-current', 'true') : dot.removeAttribute('aria-current'))
    for (const [name, end] of [['prev', at === 0], ['next', at === all.length - 1]] as const) {
      const step = button(name)
      if (step)
        marks.set(step, 'aria-disabled', end ? 'true' : null)
    }
    if (was >= 0)
      options.onChange?.(at)
  }
  function build() {
    const all = slides()
    all.forEach((slide, i) => {
      marks.set(slide, 'role', 'group')
      marks.set(slide, 'aria-roledescription', 'slide')
      marks.set(slide, 'aria-label', position(i + 1, all.length))
    })
    dots.replaceChildren(...all.map((_, i) => {
      const dot = document.createElement('button')
      dot.type = 'button'
      dot.setAttribute('aria-label', go(i + 1))
      dot.addEventListener('click', () => to(i))
      return dot
    }))
    at = -1
    read()
  }
  const queue = () => {
    frame ||= requestAnimationFrame(read)
  }
  const press = (event: Event) => {
    const step = (event.target as Element).closest('[data-mw-prev], [data-mw-next]')
    if (step)
      to(at + (step.hasAttribute('data-mw-next') ? 1 : -1))
  }
  const key = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!step || (event.target as Element).closest('input, textarea, select'))
      return
    event.preventDefault()
    to(at + step)
  }
  marks.set(root, 'role', 'group')
  marks.set(root, 'aria-roledescription', 'carousel')
  marks.set(track, 'tabindex', '0')
  track.after(dots)
  build()
  const changes = new MutationObserver(build)
  changes.observe(track, { childList: true })
  track.addEventListener('scroll', queue, { passive: true })
  root.addEventListener('click', press)
  root.addEventListener('keydown', key)
  return () => {
    cancelAnimationFrame(frame)
    changes.disconnect()
    track.removeEventListener('scroll', queue)
    root.removeEventListener('click', press)
    root.removeEventListener('keydown', key)
    dots.remove()
    marks.restore()
  }
}
