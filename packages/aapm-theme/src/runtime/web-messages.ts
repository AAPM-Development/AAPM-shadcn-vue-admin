/**
 * Messages and "Memuat data…" for pages without Vue: one stack at the bottom right, the wait always the lowest.
 *
 *   document.dispatchEvent(new CustomEvent('aapm-toast', { detail: { tone: 'success', title: 'Faktur tersimpan' } }))
 *   document.dispatchEvent(new CustomEvent('aapm-wait', { detail: { active: true } }))    and { active: false } when it is done
 *
 * A server hands over its flash message as `<template data-aapm-toast="success" data-title="Faktur tersimpan">…</template>`.
 */

const GRACE_MS = 300
/** A page that never came (a file was downloaded instead) must not leave the line standing. */
export const GIVE_UP_MS = 20000
const STAY_MS = 5000
const STAY_ERROR_MS = 8000
export const FLASH = 'template[data-aapm-toast]'

interface Message { tone?: string, title?: string, text?: string }

function stack(): HTMLElement {
  let root = document.querySelector<HTMLElement>('.aapm-web-toasts')
  if (!root) {
    root = document.createElement('section')
    root.className = 'aapm-web-toasts'
    root.setAttribute('aria-label', 'Pesan')
    document.body.append(root)
  }
  return root
}

export function showToast({ tone = 'info', title = '', text = '' }: Message) {
  if (!title && !text)
    return
  const toast = document.createElement('div')
  toast.className = 'aapm-web-toast'
  toast.dataset.tone = tone
  toast.setAttribute('role', tone === 'danger' ? 'alert' : 'status')
  const body = document.createElement('div')
  for (const [tag, content] of [['strong', title], ['p', text]] as const) {
    if (content) {
      const part = document.createElement(tag)
      part.textContent = content
      body.append(part)
    }
  }
  const close = document.createElement('button')
  close.type = 'button'
  close.setAttribute('aria-label', 'Tutup pesan')
  toast.append(body, close)
  stack().insertBefore(toast, stack().querySelector('.aapm-web-wait'))

  let timer: ReturnType<typeof setTimeout> | undefined
  const leave = () => {
    clearTimeout(timer)
    toast.remove()
  }
  const start = () => (timer = setTimeout(leave, tone === 'danger' ? STAY_ERROR_MS : STAY_MS))
  const hold = () => clearTimeout(timer)
  close.addEventListener('click', leave)
  for (const type of ['pointerenter', 'focusin'])
    toast.addEventListener(type, hold)
  for (const type of ['pointerleave', 'focusout'])
    toast.addEventListener(type, start)
  start()
}

export function showFlash(template: Element) {
  if (!(template instanceof HTMLTemplateElement))
    return
  template.remove()
  showToast({ tone: template.dataset.aapmToast, title: template.dataset.title, text: template.content.textContent?.trim() })
}

/* ---------- Waiting ---------- */

let line: HTMLElement | undefined
let waiting: ReturnType<typeof setTimeout> | undefined
let givingUp: ReturnType<typeof setTimeout> | undefined

/** Only fills time that is lost anyway: it appears after a moment, and leaves the moment the work is done. */
export function setWait(active: boolean, label = 'Memuat data…') {
  clearTimeout(waiting)
  clearTimeout(givingUp)
  if (!active) {
    line?.remove()
    line = undefined
    return
  }
  waiting = setTimeout(() => {
    line?.remove()
    line = document.createElement('div')
    line.className = 'aapm-web-toast aapm-web-wait'
    line.setAttribute('role', 'status')
    const ring = document.createElement('span')
    ring.className = 'aapm-web-ring'
    ring.setAttribute('aria-hidden', 'true')
    line.append(ring, label)
    stack().append(line)
  }, GRACE_MS)
  givingUp = setTimeout(setWait, GIVE_UP_MS, false)
}

const QUIET = '[data-aapm-no-wait]' // for a link or a form that only hands over a file

/** Does this click leave for another page of the application? */
export function leavesPage(event: MouseEvent): boolean {
  const link = event.target instanceof Element ? event.target.closest('a') : null
  if (!link?.href || link.closest(QUIET) || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    return false
  const url = new URL(link.href, location.href)
  const same = url.pathname === location.pathname && url.search === location.search && url.hash
  return url.origin === location.origin && !same && !link.hasAttribute('download') && (!link.target || link.target === '_self')
}

export function sendsPage(event: Event): boolean {
  const form = event.target as HTMLFormElement
  return !event.defaultPrevented && !form.closest(QUIET) && form.method !== 'dialog' && (!form.target || form.target === '_self')
}
