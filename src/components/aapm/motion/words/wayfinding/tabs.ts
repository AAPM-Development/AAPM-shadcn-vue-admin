/**
 * Two words for rows of destinations: the tab bar at the foot of a phone, whose marker glides to the page that is
 * open, and a row of tabs or tools that moves what does not fit into a menu at its end.
 */
import type { Playing } from '../play'
import type { Stop } from './shared'

import { DURATION, play } from '../play'
import { marker } from './shared'

/**
 * The tab bar of a phone (`.mw-tabbar`): links, of which the open one carries `aria-current="page"`. The word does
 * not decide which page is open; it watches the attribute. When it moves, a soft pill glides from the old icon to
 * the new one and that icon hops once. In calm mode the pill fades in at its new place.
 */
export function tabBar(nav: HTMLElement): Stop {
  const marks = marker()
  const pill = document.createElement('span')
  pill.className = 'mw-tabbar-pill'
  pill.setAttribute('aria-hidden', 'true')
  let last: Element | null = null
  let run: Playing | undefined
  const iconOf = (link: Element) => link.querySelector('[data-mw-tab-icon], svg') ?? link
  function place(glide: boolean) {
    const link = nav.querySelector('[aria-current="page"]')
    // The bar may have been rendered again: the pill goes back under the links.
    if (pill.parentElement !== nav)
      nav.prepend(pill)
    marks.set(nav, 'data-mw-ready', '')
    if (!link) {
      pill.hidden = true
      last = null
      return
    }
    const was = pill.getBoundingClientRect()
    const box = nav.getBoundingClientRect()
    const icon = iconOf(link).getBoundingClientRect()
    pill.hidden = false
    nav.style.setProperty('--mw-tab-x', `${+(icon.left + icon.width / 2 - box.left - nav.clientLeft).toFixed(2)}px`)
    nav.style.setProperty('--mw-tab-y', `${+(icon.top + icon.height / 2 - box.top - nav.clientTop).toFixed(2)}px`)
    if (glide && last && last !== link) {
      // From where the pill is seen right now, also in the middle of an earlier glide.
      run?.cancel()
      const now = pill.getBoundingClientRect()
      run = play(pill, { transform: [`translate(${was.left - now.left}px, ${was.top - now.top}px)`, 'none'] }, { spring: 'snap', calm: 'in' })
      play(iconOf(link), { transform: ['none', 'translateY(-3px)', 'none'] }, { duration: DURATION.enter })
    }
    last = link
  }
  place(false)
  const changes = typeof MutationObserver === 'function' ? new MutationObserver(() => place(true)) : undefined
  changes?.observe(nav, { attributes: true, attributeFilter: ['aria-current'], childList: true, subtree: true })
  const sizes = typeof ResizeObserver === 'function' ? new ResizeObserver(() => place(false)) : undefined
  sizes?.observe(nav)
  return () => {
    changes?.disconnect()
    sizes?.disconnect()
    run?.cancel()
    pill.remove()
    nav.style.removeProperty('--mw-tab-x')
    nav.style.removeProperty('--mw-tab-y')
    if (!nav.getAttribute('style'))
      nav.removeAttribute('style')
    marks.restore()
  }
}

export interface TabOverflowOptions {
  /** The word on the menu button. */
  label?: string
  /** Which item is the chosen one and therefore always stays in the row. */
  selected?: string
}

let made = 0

/**
 * A row of tabs or tool buttons that never wraps and never scrolls (`.mw-tab-overflow`, in a flex row with room for
 * the button after it). What does not fit is taken out of the row, in order from the end, and offered in a "Lainnya"
 * menu: a real button with `aria-haspopup="menu"`, arrow keys inside, Escape to leave. A menu entry presses the
 * control it stands for, so the page needs to know nothing about the menu. The chosen item always stays in the row,
 * and everything comes back when there is room. All widths are read first, then the row changes once.
 */
export function tabOverflow(list: HTMLElement, options: TabOverflowOptions = {}): Stop {
  const { label = 'Lainnya', selected = '[aria-selected="true"], [aria-current]:not([aria-current="false"]), [aria-pressed="true"]' } = options
  const id = `mw-tab-menu-${++made}`
  const more = document.createElement('button')
  more.type = 'button'
  more.className = 'mw-tab-more'
  more.setAttribute('aria-haspopup', 'menu')
  more.setAttribute('aria-expanded', 'false')
  more.setAttribute('aria-controls', id)
  more.innerHTML = '<span></span><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9L12 15L18 9"/></svg>'
  more.firstElementChild!.textContent = label
  const menu = document.createElement('div')
  menu.id = id
  menu.className = 'mw-tab-menu'
  menu.setAttribute('role', 'menu')
  menu.setAttribute('aria-label', label)
  const layer = typeof menu.showPopover === 'function'
  if (layer)
    menu.setAttribute('popover', 'manual')

  let hiddenItems: HTMLElement[] = []
  let width = -1
  let open = false
  let stopped = false
  let run: Playing | undefined
  const items = () => ([...list.children] as HTMLElement[]).filter(el => !el.hidden)
  // The row and its button share one line: the CSS lays out whatever holds them.
  const row = list.parentElement
  row?.setAttribute('data-mw-tab-row', '')

  /** Reads every width with everything in the row, then takes out what does not fit. */
  function layout() {
    if (more.previousElementSibling !== list)
      list.after(more)
    const all = items()
    for (const el of all)
      el.removeAttribute('data-mw-overflowed')
    more.hidden = false
    const gap = Number.parseFloat(getComputedStyle(list).columnGap) || 0
    const outer = list.parentElement ? Number.parseFloat(getComputedStyle(list.parentElement).columnGap) || 0 : 0
    const widths = all.map(el => el.getBoundingClientRect().width)
    const room = list.clientWidth
    const button = more.getBoundingClientRect().width
    const out: HTMLElement[] = []
    if (widths.reduce((sum, w) => sum + w, 0) + gap * Math.max(0, all.length - 1) > room + button + outer + 0.5) {
      const keep = all.findIndex(el => el.matches(selected))
      let used = keep >= 0 ? widths[keep]! : 0
      let kept = keep >= 0 ? 1 : 0
      let full = false
      all.forEach((el, i) => {
        if (i === keep)
          return
        const need = widths[i]! + (kept ? gap : 0)
        if (!full && used + need <= room + 0.5) {
          used += need
          kept++
        }
        else {
          full = true
          out.push(el)
        }
      })
    }
    for (const el of out)
      el.setAttribute('data-mw-overflowed', '')
    if (!out.length) {
      close(false)
      // A button that leaves hands its focus to the row.
      if (more === document.activeElement)
        (all.find(el => el.matches(selected)) ?? all[0])?.focus()
    }
    more.hidden = out.length === 0
    hiddenItems = out
    width = list.clientWidth
  }

  const entries = () => [...menu.querySelectorAll<HTMLElement>('[role="menuitem"]')]
  function show(from: 'first' | 'last' = 'first') {
    if (open || !hiddenItems.length)
      return
    open = true
    run?.cancel()
    menu.replaceChildren(...hiddenItems.map((item) => {
      const entry = document.createElement('button')
      entry.type = 'button'
      entry.setAttribute('role', 'menuitem')
      entry.tabIndex = -1
      entry.textContent = item.getAttribute('aria-label') ?? item.textContent.trim()
      if (item.matches(':disabled, [aria-disabled="true"]'))
        entry.setAttribute('aria-disabled', 'true')
      entry.addEventListener('click', () => choose(item, entry))
      return entry
    }))
    document.body.append(menu)
    if (layer)
      menu.showPopover()
    // Under the button, its end on the button's end, and never outside the window.
    const at = more.getBoundingClientRect()
    const box = menu.getBoundingClientRect()
    const below = at.bottom + 4 + box.height <= window.innerHeight - 8 || at.top - 4 - box.height < 8
    menu.style.left = `${Math.round(Math.max(8, Math.min(at.right - box.width, window.innerWidth - box.width - 8)))}px`
    menu.style.top = `${Math.round(below ? at.bottom + 4 : at.top - 4 - box.height)}px`
    more.setAttribute('aria-expanded', 'true')
    run = play(menu, { opacity: [0, 1], transform: [`translateY(${below ? -4 : 4}px) scale(0.98)`, 'none'] }, { duration: 170, calm: 'in' })
    entries().at(from === 'first' ? 0 : -1)?.focus()
    document.addEventListener('pointerdown', outside, true)
    window.addEventListener('resize', away)
    window.addEventListener('scroll', away, true)
  }
  function close(focusBack: boolean) {
    if (!open)
      return
    open = false
    more.setAttribute('aria-expanded', 'false')
    document.removeEventListener('pointerdown', outside, true)
    window.removeEventListener('resize', away)
    window.removeEventListener('scroll', away, true)
    if (focusBack || menu.contains(document.activeElement))
      more.focus()
    run?.cancel()
    const going = run = play(menu, { opacity: [1, 0] }, { duration: 120, ease: 'exit', calm: 'out', fill: 'forwards' })
    void going.finished.then(() => {
      if (run !== going)
        return
      run = undefined
      menu.remove()
      going.cancel()
    })
  }
  function outside(e: Event) {
    if (!menu.contains(e.target as Node) && !more.contains(e.target as Node))
      close(false)
  }
  function away(e: Event) {
    if (!(e.target instanceof Node && menu.contains(e.target)))
      close(false)
  }
  function choose(item: HTMLElement, entry: HTMLElement) {
    if (entry.getAttribute('aria-disabled') === 'true')
      return
    close(true)
    item.click()
    // The page has now made it the chosen one: once the row has made room for it, the focus follows it there.
    setTimeout(() => {
      if (!stopped && document.activeElement === more) {
        layout()
        if (!item.hasAttribute('data-mw-overflowed') && item.isConnected)
          item.focus()
      }
    })
  }
  const menuKey = (e: KeyboardEvent) => {
    const all = entries()
    const at = all.indexOf(document.activeElement as HTMLElement)
    if (e.key === 'ArrowDown')
      all[(at + 1) % all.length]?.focus()
    else if (e.key === 'ArrowUp')
      all[(at - 1 + all.length) % all.length]?.focus()
    else if (e.key === 'Home')
      all[0]?.focus()
    else if (e.key === 'End')
      all.at(-1)?.focus()
    else if (e.key === 'Escape' || e.key === 'Tab')
      close(true)
    else
      return
    if (e.key !== 'Tab')
      e.preventDefault()
  }
  const press = () => open ? close(true) : show()
  const moreKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')
      return
    e.preventDefault()
    show(e.key === 'ArrowDown' ? 'first' : 'last')
  }
  more.addEventListener('click', press)
  more.addEventListener('keydown', moreKey)
  menu.addEventListener('keydown', menuKey)

  let frame = 0
  const queue = () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0
      layout()
    })
  }
  const sizes = typeof ResizeObserver === 'function' ? new ResizeObserver(() => list.clientWidth !== width && queue()) : undefined
  const changes = typeof MutationObserver === 'function' ? new MutationObserver(queue) : undefined
  layout()
  sizes?.observe(list)
  changes?.observe(list, { attributes: true, attributeFilter: ['aria-selected', 'aria-current', 'aria-pressed', 'hidden'], childList: true, subtree: true, characterData: true })
  return () => {
    stopped = true
    cancelAnimationFrame(frame)
    sizes?.disconnect()
    changes?.disconnect()
    if (open && menu.contains(document.activeElement))
      (items().find(el => !el.hasAttribute('data-mw-overflowed')))?.focus()
    open = false
    document.removeEventListener('pointerdown', outside, true)
    window.removeEventListener('resize', away)
    window.removeEventListener('scroll', away, true)
    run?.cancel()
    run = undefined
    menu.remove()
    more.remove()
    row?.removeAttribute('data-mw-tab-row')
    for (const el of list.children)
      el.removeAttribute('data-mw-overflowed')
  }
}
