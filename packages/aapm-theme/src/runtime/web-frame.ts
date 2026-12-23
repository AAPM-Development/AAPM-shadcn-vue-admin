/**
 * The application frame in plain HTML: a menu of any depth that folds to a rail of icons, and a drawer on a phone. Without this script
 * the whole menu is simply open.
 *
 * The choice of the user is kept in the cookie `aapm_menu`, so a server can print `data-collapsed` itself and the page never jumps.
 * `data-focus` marks a page to fill in: its menu starts as a rail and nothing is remembered.
 */

export const FRAME = '[data-aapm-app]'
const GROUP = 'button[data-aapm-nav-group]'
export const PHONE = '(max-width: 47.99rem)'
const OPEN_MS = 90
const CLOSE_MS = 220

const phone = () => matchMedia(PHONE).matches
const menuOf = (root: Element) => root.querySelector<HTMLElement>('.aapm-web-sidebar')
const frameOf = (element: Element) => element.closest<HTMLElement>(FRAME)
const collapsed = (root: Element) => root.hasAttribute('data-collapsed') && !phone()
const listOf = (group: Element) => group.parentElement?.querySelector<HTMLElement>(':scope > ul')
let sequence = 0

/** Tells what is open; on the rail an icon alone gets its name as a tooltip. */
function label(root: Element) {
  const open = phone() ? root.hasAttribute('data-menu-open') : !root.hasAttribute('data-collapsed')
  for (const button of root.querySelectorAll<HTMLElement>('[data-aapm-menu]'))
    button.setAttribute('aria-expanded', String(open))
  for (const link of root.querySelectorAll<HTMLElement>('.aapm-web-nav > li > a')) {
    if (collapsed(root))
      link.title = link.textContent?.trim() ?? ''
    else
      link.removeAttribute('title')
  }
}

/** The window crossed the phone width: a drawer that was open has no place any more. */
export function resizeFrames() {
  for (const root of document.querySelectorAll<HTMLElement>(FRAME)) {
    root.removeAttribute('data-menu-open')
    for (const part of root.children)
      (part as HTMLElement).inert = false
    for (const group of root.querySelectorAll(GROUP))
      group.setAttribute('aria-expanded', String(!collapsed(root) && group.hasAttribute('data-aapm-holds')))
    label(root)
  }
}

export function refreshFrame(root: HTMLElement) {
  if (!root.hasAttribute('data-aapm-ready')) {
    if (root.hasAttribute('data-focus') || /(?:^|;\s*)aapm_menu=collapsed/.test(document.cookie))
      root.setAttribute('data-collapsed', '')
    root.setAttribute('data-aapm-ready', '')
  }
  for (const group of root.querySelectorAll<HTMLElement>(GROUP)) {
    const list = listOf(group)
    if (!list || group.hasAttribute('aria-expanded'))
      continue
    list.id ||= `aapm-menu-${++sequence}`
    group.setAttribute('aria-controls', list.id)
    group.setAttribute('aria-expanded', String(!collapsed(root) && Boolean(list.querySelector('[aria-current="page"]'))))
    if (list.querySelector('[aria-current="page"]'))
      group.setAttribute('data-aapm-holds', '')
  }
  label(root)
}

/* ---------- Groups ---------- */

function closeGroups(root: Element, except?: Element) {
  for (const group of root.querySelectorAll<HTMLElement>(`${GROUP}[aria-expanded="true"]`)) {
    if (!except || !group.parentElement!.contains(except))
      group.setAttribute('aria-expanded', 'false')
  }
}

/** On the rail a group opens beside its icon, and a group inside it beside that. */
function openGroup(group: HTMLElement) {
  const root = frameOf(group)
  const list = listOf(group)
  if (!root || !list)
    return
  if (collapsed(root)) {
    closeGroups(root, group)
    const at = group.getBoundingClientRect()
    group.setAttribute('aria-expanded', 'true')
    const room = innerHeight - 12
    list.style.setProperty('--x', `${Math.round(at.right + 10)}px`)
    list.style.setProperty('--y', `${Math.round(Math.max(12, Math.min(at.top, room - list.offsetHeight)))}px`)
    list.setAttribute('data-title', group.textContent?.trim() ?? '')
  }
  else {
    group.setAttribute('aria-expanded', 'true')
  }
}

function clickGroup(group: HTMLElement) {
  const root = frameOf(group)!
  const open = group.getAttribute('aria-expanded') === 'true'
  if (open && collapsed(root) && group.matches(':hover'))
    return // the pointer has just opened it
  if (open)
    group.setAttribute('aria-expanded', 'false')
  else
    openGroup(group)
}

let timer: ReturnType<typeof setTimeout> | undefined
/** The pointer over the rail: groups follow it after a moment, and stay while it crosses the gap to their panel. */
export function hoverFrame(event: PointerEvent) {
  if (event.pointerType !== 'mouse' || !(event.target instanceof Element))
    return
  const open = document.querySelector<HTMLElement>(`${FRAME}[data-collapsed]`)
  if (!open || phone())
    return
  clearTimeout(timer)
  const inside = event.target.closest('.aapm-web-nav') && frameOf(event.target) === open
  if (!inside) {
    if (open.querySelector(`${GROUP}[aria-expanded="true"]`))
      timer = setTimeout(closeGroups, CLOSE_MS, open)
    return
  }
  const group = event.target.closest('li')?.querySelector<HTMLElement>(`:scope > ${GROUP}`)
  timer = setTimeout(() => (group && group.contains(event.target as Element) ? openGroup(group) : closeGroups(open, event.target as Element)), OPEN_MS)
}

/* ---------- The menu itself ---------- */

function setDrawer(root: HTMLElement, open: boolean) {
  const menu = menuOf(root)
  if (!menu || root.hasAttribute('data-menu-open') === open)
    return
  root.toggleAttribute('data-menu-open', open)
  for (const part of root.children)
    (part as HTMLElement).inert = open && part !== menu
  label(root)
  const target = open ? menu.querySelector<HTMLElement>('[aria-current="page"], a, button') : root.querySelector<HTMLElement>(':scope > :not(.aapm-web-sidebar) [data-aapm-menu]')
  target?.focus()
}

function toggleMenu(root: HTMLElement) {
  if (phone()) {
    setDrawer(root, !root.hasAttribute('data-menu-open'))
    return
  }
  const fold = root.toggleAttribute('data-collapsed')
  for (const group of root.querySelectorAll(GROUP))
    group.setAttribute('aria-expanded', String(!fold && group.hasAttribute('data-aapm-holds')))
  if (!root.hasAttribute('data-focus'))
    document.cookie = `aapm_menu=${fold ? 'collapsed' : 'open'}; path=/; max-age=31536000; samesite=lax`
  label(root)
}

/** Handles a click in or around the menu; false when it was something else. */
export function clickFrame(target: Element): boolean {
  const button = target.closest<HTMLElement>(`[data-aapm-menu], ${GROUP}`)
  const root = button && frameOf(button)
  if (button && root) {
    if (button.matches(GROUP))
      clickGroup(button)
    else
      toggleMenu(root)
    return true
  }
  const open = document.querySelector<HTMLElement>(`${FRAME}[data-menu-open]`)
  if (open && (target === open || target.closest('.aapm-web-sidebar a')))
    setDrawer(open, false) // the shade beside the drawer, or a page chosen in it
  const rail = document.querySelector(`${FRAME}[data-collapsed]`)
  if (rail && !phone() && !target.closest('.aapm-web-nav'))
    closeGroups(rail)
  return false
}

export function keyFrame(event: KeyboardEvent): boolean {
  if (!(event.target instanceof Element))
    return false
  const drawer = document.querySelector<HTMLElement>(`${FRAME}[data-menu-open]`)
  if (event.key === 'Escape' && drawer) {
    setDrawer(drawer, false)
    return true
  }
  const item = event.target.closest<HTMLElement>('.aapm-web-nav a, .aapm-web-nav button')
  const root = item && frameOf(item)
  if (!item || !root || !collapsed(root))
    return false
  if (event.key === 'ArrowRight' && item.matches(GROUP)) {
    openGroup(item)
    listOf(item)?.querySelector<HTMLElement>('a, button')?.focus()
    return true
  }
  const parent = item.closest('ul')?.parentElement?.querySelector<HTMLElement>(`:scope > ${GROUP}`)
  if ((event.key === 'ArrowLeft' || event.key === 'Escape') && parent) {
    parent.setAttribute('aria-expanded', 'false')
    parent.focus()
    return true
  }
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')
    return false
  const items = [...item.closest('ul')!.querySelectorAll<HTMLElement>(':scope > li > :is(a, button)')]
  items[(items.indexOf(item) + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus()
  return true
}
