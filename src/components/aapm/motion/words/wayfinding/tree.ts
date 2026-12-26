/**
 * A tree out of nested lists. The markup is what a server writes anyway:
 *   <ul class="mw-tree" aria-label="…"><li><span>Farm</span><ul><li><span>Kandang A</span></li></ul></li></ul>
 * The first element of each `<li>` is its row; a list after it makes the row a branch. The word adds the roles, the
 * states and the keyboard of a tree, and takes all of it away again.
 */
import type { Stop } from './shared'

import { marker } from './shared'

export interface TreeOptions {
  /** Called when a row is chosen: by a press, or by Enter or Space. */
  onSelect?: (row: HTMLElement) => void
  /** Called after a branch opened or closed. */
  onToggle?: (row: HTMLElement, open: boolean) => void
}

let made = 0

/**
 * Nested lists as a `role="tree"`. Up and Down walk the rows in view, Right opens a branch or steps into it, Left
 * closes it or goes to its parent, Home and End jump, a letter goes to the next row that starts with it, and `*`
 * opens every branch beside the current row. One row is in the tab order (roving `tabindex`). A branch that is closed
 * is `inert`, so nothing inside it can be reached. Rows that start out with `aria-expanded="true"` stay open, and a
 * row with `aria-selected="true"` or `aria-current` starts as the chosen one.
 */
export function tree(root: HTMLElement, options: TreeOptions = {}): Stop {
  const marks = marker()
  const rowOf = (item: Element) => [...item.children].find(el => !el.matches('ul, ol')) as HTMLElement | undefined
  const groupOf = (row: Element) => [...(row.parentElement?.children ?? [])].find(el => el.matches('ul, ol')) as HTMLElement | undefined
  const rows = () => [...root.querySelectorAll<HTMLElement>('li')].map(rowOf).filter((row): row is HTMLElement => !!row)
  const isOpen = (row: Element) => row.getAttribute('aria-expanded') === 'true'
  /** Rows that no closed branch hides, in reading order. */
  const inView = () => rows().filter((row) => {
    for (let list = row.parentElement?.parentElement; list && list !== root; list = list.parentElement?.parentElement) {
      const parent = list.parentElement && rowOf(list.parentElement)
      if (parent && !isOpen(parent))
        return false
    }
    return true
  })
  const parentOf = (row: Element) => {
    const list = row.parentElement?.parentElement
    return list && list !== root && list.parentElement ? rowOf(list.parentElement) : undefined
  }
  const levelOf = (row: Element) => {
    let level = 1
    for (let p = parentOf(row); p; p = parentOf(p))
      level++
    return level
  }

  /** Rows this word has stamped, so a `tabindex="0"` it wrote itself is told from one the page wrote. */
  const stamped = new WeakSet<Element>()

  /** Roles, levels and states for every row there is now. Safe to run again after the lists changed. */
  function stamp() {
    marks.set(root, 'role', 'tree')
    const all = rows()
    const chosen = all.find(row => row.getAttribute('aria-selected') === 'true') ?? all.find(row => row.hasAttribute('aria-current'))
    const tabbed = all.find(row => row.getAttribute('tabindex') === '0' && stamped.has(row)) ?? chosen ?? all[0]
    for (const row of all) {
      const item = row.parentElement!
      const group = groupOf(row)
      const siblings: Element[] = [...item.parentElement!.children].filter(el => el.matches('li'))
      stamped.add(row)
      marks.set(item, 'role', 'none')
      marks.set(row, 'role', 'treeitem')
      marks.set(row, 'aria-level', String(levelOf(row)))
      marks.set(row, 'aria-setsize', String(siblings.length))
      marks.set(row, 'aria-posinset', String(siblings.indexOf(item) + 1))
      marks.set(row, 'aria-selected', String(row === chosen))
      marks.set(row, 'tabindex', row === tabbed ? '0' : '-1')
      if (group) {
        if (!group.id)
          marks.set(group, 'id', `mw-tree-${++made}`)
        marks.set(group, 'role', 'group')
        marks.set(row, 'aria-owns', group.id)
        marks.set(row, 'aria-expanded', String(isOpen(row)))
        marks.set(group, 'inert', isOpen(row) ? null : '')
      }
    }
  }
  function focus(row: HTMLElement | undefined) {
    if (!row)
      return
    for (const other of rows())
      marks.set(other, 'tabindex', other === row ? '0' : '-1')
    row.focus()
  }
  function toggle(row: HTMLElement, open = !isOpen(row)) {
    const group = groupOf(row)
    if (!group || open === isOpen(row))
      return
    // A branch that closes around the focus hands it to its own row.
    if (!open && group.contains(document.activeElement))
      focus(row)
    marks.set(row, 'aria-expanded', String(open))
    marks.set(group, 'inert', open ? null : '')
    options.onToggle?.(row, open)
  }
  function select(row: HTMLElement) {
    for (const other of rows())
      marks.set(other, 'aria-selected', String(other === row))
    options.onSelect?.(row)
  }

  let typed = ''
  let typing: ReturnType<typeof setTimeout> | undefined
  const keydown = (e: KeyboardEvent) => {
    const row = (e.target as Element).closest?.<HTMLElement>('[role="treeitem"]')
    if (!row || !root.contains(row) || e.ctrlKey || e.metaKey || e.altKey)
      return
    const seen = inView()
    const at = seen.indexOf(row)
    const group = groupOf(row)
    let handled = true
    if (e.key === 'ArrowDown') {
      focus(seen[at + 1])
    }
    else if (e.key === 'ArrowUp') {
      focus(seen[at - 1])
    }
    else if (e.key === 'ArrowRight') {
      if (group && !isOpen(row))
        toggle(row, true)
      else if (group)
        focus(seen[at + 1])
    }
    else if (e.key === 'ArrowLeft') {
      if (group && isOpen(row))
        toggle(row, false)
      else
        focus(parentOf(row))
    }
    else if (e.key === 'Home') {
      focus(seen[0])
    }
    else if (e.key === 'End') {
      focus(seen.at(-1))
    }
    else if (e.key === '*') {
      for (const item of row.parentElement!.parentElement!.children) {
        const beside = rowOf(item)
        if (beside)
          toggle(beside, true)
      }
    }
    else if (e.key === 'Enter' || e.key === ' ') {
      select(row)
      // A row that is a link keeps its own Enter; anything else opens and closes.
      if (row.matches('a[href]') && e.key === 'Enter')
        return
      toggle(row)
    }
    else if (e.key.length === 1 && e.key.trim()) {
      clearTimeout(typing)
      typed += e.key.toLowerCase()
      typing = setTimeout(() => (typed = ''), 500)
      // One letter moves on from the current row; more letters may stay on it.
      const order = [...seen.slice(at + (typed.length > 1 ? 0 : 1)), ...seen.slice(0, at + 1)]
      focus(order.find(other => other.textContent.trim().toLowerCase().startsWith(typed)))
    }
    else {
      handled = false
    }
    if (handled)
      e.preventDefault()
  }
  const click = (e: MouseEvent) => {
    const row = (e.target as Element).closest?.<HTMLElement>('[role="treeitem"]')
    if (!row || !root.contains(row))
      return
    for (const other of rows())
      marks.set(other, 'tabindex', other === row ? '0' : '-1')
    select(row)
    toggle(row)
  }
  // Rows that arrive later (a branch loaded on demand, a re-render) become part of the tree.
  const changes = typeof MutationObserver === 'function' ? new MutationObserver(stamp) : undefined
  stamp()
  changes?.observe(root, { childList: true, subtree: true })
  root.addEventListener('keydown', keydown)
  root.addEventListener('click', click)
  return () => {
    changes?.disconnect()
    clearTimeout(typing)
    root.removeEventListener('keydown', keydown)
    root.removeEventListener('click', click)
    marks.restore()
  }
}
