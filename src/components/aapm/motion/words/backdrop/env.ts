/**
 * A thin frame around the whole viewport with a small tab that names a state the user must not forget: a trial
 * mode, practice data, no connection. It is there for as long as the state lasts and takes no pointer events.
 */
import { DURATION, play } from '../play'

type Stop = () => void

export interface EnvOptions {
  /** The colour of the state: a status tone or the primary colour. Default `warning`. */
  tone?: 'warning' | 'info' | 'danger' | 'success' | 'primary'
  /** Which edge the tab hangs from. Default `top`. */
  at?: 'top' | 'bottom'
}

/**
 * Shows the frame (`.mw-env`) and its tab (`role="status"`, so the label is spoken once). `stop()` fades it out, a
 * little faster than it came, and removes it. Inside the safe areas of a phone.
 */
export function envFrame(label: string, { tone = 'warning', at = 'top' }: EnvOptions = {}): Stop {
  const frame = document.createElement('div')
  frame.className = 'mw-env'
  frame.dataset.tone = tone
  frame.dataset.at = at
  const tab = document.createElement('span')
  tab.className = 'mw-env-tab'
  tab.setAttribute('role', 'status')
  frame.append(tab)
  document.body.append(frame)
  let gone = false
  // A live region speaks what changes in it, so the label arrives a frame after the tab.
  const fill = () => !gone && (tab.textContent = label)
  if (typeof requestAnimationFrame === 'function')
    requestAnimationFrame(fill)
  else
    fill()
  play(frame, { opacity: [0, 1] }, { duration: 200, calm: 'in' })
  return () => {
    if (gone)
      return
    gone = true
    void play(frame, { opacity: [1, 0] }, { duration: Math.round(DURATION.base * 0.6), ease: 'exit', calm: 'out', fill: 'forwards' }).finished.then(() => frame.remove())
  }
}
