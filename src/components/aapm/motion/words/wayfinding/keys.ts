/**
 * Shortcut hints that answer the hand. Each `<kbd data-mw-key="k">` is one key cap; `data-mw-mod="mod"` on it makes
 * it the end of a chord. A cap goes down while its real key is held, so the reader sees that the page heard them.
 */
import type { Stop } from './shared'

export interface KeyHintsOptions {
  /** Called once for every full chord, with the chord as written in the markup (`mod+k`) and its cap. */
  onShortcut?: (combo: string, kbd: HTMLElement) => void
  /** Keep the browser from acting on a chord that was handled. Default: true. */
  prevent?: boolean
  /** Draw and read `mod` as Command. Default: found out from the device. */
  apple?: boolean
}

const ALIAS: Record<string, string> = { ' ': 'space', 'spacebar': 'space', 'escape': 'esc', 'control': 'ctrl', 'os': 'meta', 'cmd': 'meta', 'command': 'meta', 'option': 'alt', 'arrowup': 'up', 'arrowdown': 'down', 'arrowleft': 'left', 'arrowright': 'right', 'return': 'enter' }
const MODIFIERS = ['ctrl', 'meta', 'alt', 'shift'] as const
const isApple = () => typeof navigator !== 'undefined' && /mac|iphone|ipad|ipod/i.test((navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform || navigator.platform || '')

/**
 * Key caps that go down with the real keys. `data-mw-key` is the key (`k`, `/`, `enter`, `esc`, `shift`, or `mod`);
 * `data-mw-mod` lists the keys that must be held with it (`mod`, `shift`, `alt`, `ctrl`). `mod` is Command on Apple
 * devices and Ctrl elsewhere, and a cap whose key is `mod` is drawn that way. `onShortcut` fires once per chord, not
 * again while the keys repeat. Typing in a field is left alone unless the chord has Ctrl, Command or Alt in it.
 * The hints are for the eye: every action they name needs a button as well.
 */
export function keyHints(root: ParentNode = document, options: KeyHintsOptions = {}): Stop {
  const apple = options.apple ?? isApple()
  const name = (key: string) => {
    const k = key.toLowerCase()
    return k === 'mod' ? (apple ? 'meta' : 'ctrl') : ALIAS[k] ?? k
  }
  const caps = () => [...root.querySelectorAll<HTMLElement>('kbd[data-mw-key]')]
  const modsOf = (kbd: HTMLElement) => (kbd.dataset.mwMod ?? '').split(/[\s+]+/).filter(Boolean)
  const held = new Set<string>()
  /** What a `mod` cap held before the word drew on it. */
  const drawn = new Map<HTMLElement, string>()
  function draw() {
    for (const kbd of caps()) {
      const label = apple ? '⌘' : 'Ctrl'
      if (kbd.dataset.mwKey!.toLowerCase() !== 'mod' || kbd.textContent === label)
        continue
      if (!drawn.has(kbd))
        drawn.set(kbd, kbd.textContent)
      kbd.textContent = label
    }
  }
  function paint() {
    for (const kbd of caps())
      kbd.toggleAttribute('data-mw-down', held.has(name(kbd.dataset.mwKey!)) && modsOf(kbd).every(mod => held.has(name(mod))))
  }
  const typing = (e: KeyboardEvent) => {
    const el = e.target as HTMLElement | null
    return !!el?.matches?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])') && !(e.ctrlKey || e.metaKey || e.altKey)
  }
  const down = (e: KeyboardEvent) => {
    if (!e.key || typing(e))
      return
    const key = name(e.key)
    held.add(key)
    paint()
    if (e.repeat || (MODIFIERS as readonly string[]).includes(key))
      return
    const now: Record<string, boolean> = { ctrl: e.ctrlKey, meta: e.metaKey, alt: e.altKey, shift: e.shiftKey }
    const chord = caps().find((kbd) => {
      if (name(kbd.dataset.mwKey!) !== key)
        return false
      const wanted = modsOf(kbd).map(name)
      // A sign such as `?` already needs Shift on most keyboards: Shift only counts where a letter or digit asks for it.
      return MODIFIERS.every(mod => now[mod] === wanted.includes(mod) || (mod === 'shift' && !wanted.includes(mod) && !/^[a-z0-9]$/.test(key) && key.length === 1))
    })
    if (!chord)
      return
    if (options.prevent !== false)
      e.preventDefault()
    options.onShortcut?.([...modsOf(chord), chord.dataset.mwKey!].join('+').toLowerCase(), chord)
  }
  const up = (e: KeyboardEvent) => {
    if (!e.key)
      return
    const key = name(e.key)
    // While Command is held macOS sends no keyup for the other keys: letting go of it lets go of all.
    if (key === 'meta')
      held.clear()
    else
      held.delete(key)
    paint()
  }
  const release = () => {
    if (!held.size)
      return
    held.clear()
    paint()
  }
  const hidden = () => document.hidden && release()
  const changes = typeof MutationObserver === 'function' ? new MutationObserver(records => records.some(r => r.addedNodes.length) && draw()) : undefined
  draw()
  changes?.observe(root === document ? document.body : root as Node, { childList: true, subtree: true })
  window.addEventListener('keydown', down, true)
  window.addEventListener('keyup', up, true)
  window.addEventListener('blur', release)
  document.addEventListener('visibilitychange', hidden)
  return () => {
    changes?.disconnect()
    window.removeEventListener('keydown', down, true)
    window.removeEventListener('keyup', up, true)
    window.removeEventListener('blur', release)
    document.removeEventListener('visibilitychange', hidden)
    held.clear()
    for (const kbd of caps())
      kbd.removeAttribute('data-mw-down')
    for (const [kbd, text] of drawn)
      kbd.textContent = text
    drawn.clear()
  }
}
