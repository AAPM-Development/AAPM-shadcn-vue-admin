import { staggerDelay } from '../play'

type Stop = () => void
const ARIA = ['role', 'aria-valuemin', 'aria-valuemax', 'aria-valuenow', 'aria-valuetext'] as const

/**
 * One bar in named segments (`.mw-stages`, each child a stage with its name as text): `set(1, 0.4)` says the second
 * stage is 40% done. The stages before it are full and take the success tone with a small tick, the running one's
 * name is in full ink, and a jump over several stages fills them one after another. The fill is a `scaleX` driven by
 * `--mw-share` on each stage, so server HTML can render any moment of it. The whole is one `progressbar`: the
 * overall share as `aria-valuenow`, the stage and its own share as `aria-valuetext` ("Periksa, 40%").
 */
export function stages(el: HTMLElement, { doneText = 'Selesai' }: { doneText?: string } = {}): { set: (index: number, share: number) => void, stop: Stop } {
  const found = ARIA.map(name => el.getAttribute(name))
  const parts = new Map<HTMLElement, { state: string | null, style: string | null }>()
  if (!found[0])
    el.setAttribute('role', 'progressbar')
  el.setAttribute('aria-valuemin', '0')
  el.setAttribute('aria-valuemax', '100')

  function set(index: number, share: number) {
    const all = [...el.children].filter((part): part is HTMLElement => part instanceof HTMLElement)
    if (!all.length)
      return
    const at = Math.min(all.length - 1, Math.max(0, Math.trunc(index) || 0))
    const part = Math.min(1, Math.max(0, share || 0))
    const finished = at === all.length - 1 && part >= 1
    const moved: HTMLElement[] = []
    all.forEach((stage, i) => {
      if (!parts.has(stage))
        parts.set(stage, { state: stage.getAttribute('data-state'), style: stage.getAttribute('style') })
      const next = i < at ? 1 : i === at ? part : 0
      const was = Number.parseFloat(stage.style.getPropertyValue('--mw-share')) || 0
      if (next > was)
        moved.push(stage)
      else if (next < was)
        moved.unshift(stage)
      stage.style.setProperty('--mw-share', String(next))
      stage.style.removeProperty('--mw-delay')
      if (i < at || finished)
        stage.dataset.state = 'done'
      else if (i === at)
        stage.dataset.state = 'current'
      else
        delete stage.dataset.state
    })
    // In turn: forward when it advances, from the far end when it goes back.
    moved.forEach((stage, i) => i && stage.style.setProperty('--mw-delay', `${staggerDelay(i, moved.length)}ms`))
    const name = (all[at]!.dataset.mwLabel ?? all[at]!.textContent ?? '').replace(/\s+/g, ' ').trim()
    el.setAttribute('aria-valuenow', String(Math.round((at + part) / all.length * 100)))
    el.setAttribute('aria-valuetext', finished ? doneText : `${name}, ${Math.round(part * 100)}%`)
  }

  return {
    set,
    stop() {
      for (const [stage, was] of parts) {
        for (const [name, value] of [['data-state', was.state], ['style', was.style]] as const) {
          if (value === null)
            stage.removeAttribute(name)
          else
            stage.setAttribute(name, value)
        }
      }
      parts.clear()
      ARIA.forEach((name, i) => found[i] === null ? el.removeAttribute(name) : el.setAttribute(name, found[i]!))
    },
  }
}
