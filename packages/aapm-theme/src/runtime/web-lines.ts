/**
 * The lines of a document in a plain form: a row is added from its `<template>`, a row goes with its button, and the focus stays where
 * the work is. `__index__` in a name or an id of the template becomes the number of the new row.
 */

const ROOT = '[data-aapm-lines]'
const ADD = 'button[data-aapm-add-line]'
const REMOVE = 'button[data-aapm-remove-line]'
const FIELD = 'input:not([type="hidden"], .aapm-web-date-native), select, textarea'

const rowsOf = (root: Element) => [...root.querySelectorAll<HTMLTableRowElement>('tbody > tr')]
const next = new WeakMap<Element, number>()

export function refreshLines(root: Element) {
  const rows = rowsOf(root)
  const least = Number(root.getAttribute('data-aapm-least') ?? 1)
  rows.forEach((row, i) => row.querySelector(REMOVE)?.setAttribute('aria-label', `Hapus baris ${i + 1}`))
  for (const button of root.querySelectorAll<HTMLButtonElement>(REMOVE))
    button.hidden = rows.length <= least
  for (const button of root.querySelectorAll<HTMLButtonElement>(ADD))
    button.toggleAttribute('data-aapm-ready', Boolean(root.querySelector('template[data-aapm-line]')))
}

function announce(root: Element) {
  root.dispatchEvent(new CustomEvent('aapm-change', { bubbles: true, composed: true, detail: { value: rowsOf(root).length } }))
}

/** Handles a click on one of the two buttons; false when it was something else. */
export function clickLine(target: Element, upgrade: (field: Element) => void): boolean {
  const button = target.closest<HTMLButtonElement>(`${ADD}, ${REMOVE}`)
  const root = button?.closest(ROOT)
  const body = root?.querySelector('tbody')
  if (!button || !root || !body || button.disabled)
    return false

  if (button.matches(REMOVE)) {
    const rows = rowsOf(root)
    const at = rows.indexOf(button.closest('tr')!)
    rows[at]?.remove()
    refreshLines(root)
    const near = rowsOf(root)[Math.min(at, rows.length - 2)]?.querySelector<HTMLElement>(REMOVE)
    ;(near && !near.hidden ? near : root.querySelector<HTMLElement>(ADD))?.focus()
    announce(root)
    return true
  }

  const template = root.querySelector<HTMLTemplateElement>('template[data-aapm-line]')
  if (!template)
    return false
  const index = next.get(root) ?? Number(root.getAttribute('data-aapm-next') ?? rowsOf(root).length)
  next.set(root, index + 1)
  const holder = document.createElement('tbody')
  holder.innerHTML = template.innerHTML.replaceAll('__index__', String(index))
  const row = holder.querySelector('tr')
  if (!row)
    return false
  body.append(row)
  row.querySelectorAll('input').forEach(upgrade)
  refreshLines(root)
  row.querySelector<HTMLElement>(FIELD)?.focus()
  announce(root)
  return true
}

export const LINES = ROOT
