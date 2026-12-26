import { spoken } from '../aria'

type Stop = () => void

export interface ConnectionOptions {
  /** Said while there is no connection. */
  offline?: string
  /** Said when it is back. */
  back?: string
  /** How long the good news stays before the banner folds away, in ms. */
  hold?: number
  /**
   * Real reachability: `navigator.onLine` only knows about the network cable. Resolves `true` when the server
   * answers (a HEAD request to a small file, say). Asked at the start, when the browser says it is online again,
   * and every `every` ms while the banner says there is no connection.
   */
  probe?: () => boolean | Promise<boolean>
  every?: number
  onChange?: (online: boolean) => void
}

/**
 * A banner that says the connection is gone and folds away once it is back (`.mw-offline`, one child that holds the
 * row). It listens to `online` and `offline`, starts in the state the page is really in, and takes the success tone
 * for a moment on the way out. The text goes into `[data-mw-text]`, made when the banner has none. A request that
 * failed can ask it to look again at once: `banner.dispatchEvent(new CustomEvent('mw-check'))`.
 */
export function connection(banner: HTMLElement, options: ConnectionOptions = {}): Stop {
  const { offline = 'Tidak ada koneksi. Perubahan disimpan di perangkat ini.', back = 'Tersambung lagi', hold = 2400, probe, every = 5000, onChange } = options
  const found = { state: banner.getAttribute('data-state'), text: banner.querySelector('[data-mw-text]')?.textContent }
  const made = new Set<Element>()
  const live = spoken('', true)
  let online = true
  let asking = false
  let stopped = false
  let leave: ReturnType<typeof setTimeout> | undefined
  let again: ReturnType<typeof setTimeout> | undefined

  /** Looked up each time: a framework may have rendered the banner anew. */
  function slot(): HTMLElement {
    const text = banner.querySelector<HTMLElement>('[data-mw-text]')
    if (text)
      return text
    const row = document.createElement('div')
    const fresh = document.createElement('p')
    fresh.dataset.mwText = ''
    row.append(fresh)
    banner.prepend(row)
    made.add(row)
    return fresh
  }
  function say(text: string) {
    slot().textContent = text
    if (!live.isConnected)
      banner.append(live)
    live.textContent = text
  }
  function down() {
    clearTimeout(leave)
    if (online) {
      online = false
      banner.dataset.state = 'offline'
      say(offline)
      onChange?.(false)
    }
    // Only a probe can tell that a connected browser reaches the server again.
    clearTimeout(again)
    if (probe && !stopped && !document.hidden)
      again = setTimeout(check, every)
  }
  function up() {
    clearTimeout(again)
    if (online)
      return
    online = true
    banner.dataset.state = 'back'
    say(back)
    onChange?.(true)
    leave = setTimeout(() => delete banner.dataset.state, hold)
  }
  async function check() {
    if (asking || stopped)
      return
    if (navigator.onLine === false)
      return down()
    if (!probe)
      return up()
    asking = true
    const reached = await Promise.resolve().then(probe).catch(() => false)
    asking = false
    if (stopped)
      return
    if (reached)
      up()
    else
      down()
  }
  const seen = () => !document.hidden && !online && void check()
  window.addEventListener('online', check)
  window.addEventListener('offline', down)
  banner.addEventListener('mw-check', check)
  document.addEventListener('visibilitychange', seen)
  banner.append(live)
  if (navigator.onLine === false)
    down()
  else if (probe)
    void check()

  return () => {
    stopped = true
    clearTimeout(leave)
    clearTimeout(again)
    window.removeEventListener('online', check)
    window.removeEventListener('offline', down)
    banner.removeEventListener('mw-check', check)
    document.removeEventListener('visibilitychange', seen)
    live.remove()
    made.forEach(node => node.remove())
    const text = banner.querySelector('[data-mw-text]')
    if (text && found.text !== undefined)
      text.textContent = found.text
    if (found.state === null)
      banner.removeAttribute('data-state')
    else
      banner.setAttribute('data-state', found.state)
  }
}
