import { DURATION, play } from '../play'
import { whileSeen } from './shared'

type Stop = () => void
export type SyncState = 'idle' | 'syncing' | 'done' | 'offline' | 'error'

const LABEL: Record<SyncState, string> = {
  idle: 'Tersinkron',
  syncing: 'Menyinkronkan',
  done: 'Tersinkron',
  offline: 'Luring, menunggu koneksi',
  error: 'Gagal menyinkronkan',
}
const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
  + '<g data-mw-glyph="arrows"><g data-mw-turn><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></g></g>'
  + '<g data-mw-glyph="done"><path pathLength="1" d="M5 12.5l4.5 4.5L19 7.5"/></g>'
  + '<g data-mw-glyph="offline"><path d="M5.78 5.78A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.31-.19"/><path d="M21.53 16.5A4.5 4.5 0 0 0 17.5 10h-1.79A7 7 0 0 0 10 5.07"/><path d="m2 2 20 20"/></g>'
  + '<g data-mw-glyph="error"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/></g>'
  + '</svg>'

interface Held { timer?: ReturnType<typeof setTimeout>, unwatch?: Stop, idle?: string }
const held = new WeakMap<HTMLElement, Held>()

/** The icon box and the text, made when the page has not rendered them (or a re-render took them away). */
function parts(el: HTMLElement) {
  let icon = el.querySelector<HTMLElement>('[data-mw-sync-icon]')
  if (!icon) {
    icon = document.createElement('span')
    icon.dataset.mwSyncIcon = ''
    icon.setAttribute('aria-hidden', 'true')
    icon.innerHTML = ICON
    el.prepend(icon)
  }
  let text = el.querySelector<HTMLElement>('[data-mw-sync-label]')
  if (!text) {
    text = document.createElement('span')
    text.dataset.mwSyncLabel = ''
    el.append(text)
  }
  return { icon, text }
}

/**
 * The state of a sync in one icon box and a few words (`.mw-sync`, `role="status"`): two arrows that turn while it
 * syncs, a check that draws when it is done and gives way to the resting state after two seconds, a struck cloud
 * when there is no connection, a warning when it failed. The turning is the only loop: it ends with the state and
 * rests while the element is off screen or the tab is hidden. `data-state` is the rest state, so server HTML with
 * the same parts shows it without script.
 */
export function setSync(el: HTMLElement, state: SyncState, label?: string): void {
  const hold = held.get(el) ?? {}
  held.set(el, hold)
  clearTimeout(hold.timer)
  hold.timer = undefined
  const { icon, text } = parts(el)
  if (!el.hasAttribute('role'))
    el.setAttribute('role', 'status')
  if (state === 'idle' && label !== undefined)
    hold.idle = label
  const say = label ?? (state === 'idle' ? hold.idle : undefined) ?? LABEL[state]
  const was = el.dataset.state ?? 'idle'
  const turn = icon.querySelector('[data-mw-turn]')
  // Where the arrows are in their turn, before the state takes the loop away.
  const at = was === 'syncing' && state === 'idle' ? turn?.getAnimations?.()[0]?.effect?.getComputedTiming().progress : undefined
  if (state !== 'syncing') {
    hold.unwatch?.()
    hold.unwatch = undefined
  }
  el.dataset.state = state
  if (state === 'syncing')
    hold.unwatch ??= whileSeen(el)
  if (text.textContent !== say) {
    text.textContent = say
    play(text, { opacity: [0, 1] }, { duration: DURATION.base, calm: 'in' })
  }
  if (turn && typeof at === 'number' && at > 0.02)
    play(turn, { transform: [`rotate(${Math.round(at * 360)}deg)`, 'rotate(360deg)'] }, { duration: 160 + (1 - at) * 240 })
  if (state === 'done') {
    const check = icon.querySelector('[data-mw-glyph="done"] path')
    if (check && was !== 'done')
      play(check, { strokeDashoffset: [1, 0] }, { duration: 320, ease: 'emphasis', delay: 60, calm: 'in' })
    hold.timer = setTimeout(() => el.isConnected && setSync(el, 'idle'), 2000)
  }
}
