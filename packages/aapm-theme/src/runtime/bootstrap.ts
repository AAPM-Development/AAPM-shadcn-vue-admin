/**
 * Bootstrap 5.3 → the shadcn `data-slot` / `data-state` contract, so the AAPM CSS and motion modules
 * (written for the Vue template) run unchanged on CodeIgniter / Laravel Blade / plain Bootstrap pages.
 *
 * - Tags: every element of BOOTSTRAP_SLOTS gets data-slot (+ data-variant / data-size / data-side).
 * - State: checkbox / switch / radio checked, tab and pane active, menu / dialog / sheet / tooltip /
 *   popover / collapse open, `.is-invalid` → aria-invalid (the field shake listens to aria-invalid).
 * - Exit motion: Bootstrap hides at once once its own fade is off (aapm-bootstrap.css, under
 *   html[data-aapm-motion]). Its `hide.bs.*` events are cancelable, so the bridge cancels the first one,
 *   sets data-state="closed" (the CSS plays the same exit keyframe as the Vue component), waits for it,
 *   then hides for real. Without window.bootstrap the exit is instant.
 * - Blocked submit: a `.needs-validation` form that fails checkValidity() focuses the first invalid
 *   control and shakes, exactly as useBlockedFeedback does in the Vue app.
 */
import { focusFirstInvalid, shake } from '@/components/aapm/motion/motion-blur'
import { cascadeMenu, enhanceMenu, placePill } from '@/plugins/motion/select-pill.module'

import { BOOTSTRAP_SLOTS } from '../bootstrap-slots.mjs'

interface BsInstance { hide: () => void, tip?: HTMLElement | null }
interface BsComponent { getInstance: (el: Element) => BsInstance | null }
type Bs = Record<'Modal' | 'Offcanvas' | 'Dropdown' | 'Tooltip' | 'Popover' | 'Collapse', BsComponent | undefined>

const bs = (): Partial<Bs> => ((window as unknown as { bootstrap?: Partial<Bs> }).bootstrap ?? {})

/* ---------- tagging ---------- */

const ALL = BOOTSTRAP_SLOTS.map(s => s.match).join(', ')

function tag(el: Element) {
  for (const entry of BOOTSTRAP_SLOTS) {
    if (!el.matches(entry.match))
      continue
    if (!el.hasAttribute('data-slot'))
      el.setAttribute('data-slot', entry.slot)
    else if (el.getAttribute('data-slot') !== entry.slot)
      continue
    for (const [axis, values] of Object.entries(entry.axes ?? {})) {
      const value = values.find(([, sel]) => el.matches(sel))?.[0] ?? 'bootstrap'
      el.setAttribute(`data-${axis}`, value)
    }
    break
  }
  syncState(el)
}

function tagTree(root: ParentNode) {
  if (root instanceof Element && root.matches(ALL))
    tag(root)
  root.querySelectorAll(ALL).forEach(tag)
  root.querySelectorAll('.form-control, .form-select, .form-check-input').forEach(tagField)
}

/** The label + control + message wrapper of a Bootstrap field, so a shake moves them together. */
function tagField(control: Element) {
  const check = control.closest('.form-check')
  const field = check ?? control.parentElement?.closest(':has(> .form-label), :has(> .input-group)')
  if (field && !field.hasAttribute('data-slot') && !field.matches('form, .card-body, .modal-body')) {
    field.setAttribute('data-slot', 'field')
    // a checkbox, switch or radio with its label is the app's <Field orientation="horizontal">
    if (check)
      field.setAttribute('data-orientation', 'horizontal')
  }
}

/* ---------- state ---------- */

function setState(el: Element, state: string) {
  if (el.getAttribute('data-state') !== state)
    el.setAttribute('data-state', state)
}

function syncState(el: Element) {
  const slot = el.getAttribute('data-slot')
  if (el instanceof HTMLInputElement && (slot === 'checkbox' || slot === 'switch' || slot === 'radio-group-item'))
    setState(el, el.indeterminate ? 'indeterminate' : el.checked ? 'checked' : 'unchecked')
  else if (slot === 'tabs-trigger')
    setState(el, el.classList.contains('active') ? 'active' : 'inactive')
  else if (slot === 'tabs-content')
    setState(el, el.classList.contains('active') ? 'active' : 'inactive')
  if (el.matches('.form-control, .form-select, .form-check-input')) {
    const invalid = el.classList.contains('is-invalid') || (!!el.closest('.was-validated') && (el as HTMLInputElement).validity?.valid === false)
    if (invalid)
      el.setAttribute('aria-invalid', 'true')
    else if (el.getAttribute('aria-invalid') === 'true')
      el.removeAttribute('aria-invalid')
  }
}

/* ---------- exit motion ---------- */

const letGo = new WeakSet<Element>()

/** Resolves when `el`'s current animation ends (or at once when it has none, e.g. reduced motion). */
function afterExit(el: Element): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      const cs = getComputedStyle(el)
      const total = Math.max(...cs.animationDuration.split(',').map((d, i) => Number.parseFloat(d) * (d.endsWith('ms') ? 1 : 1000) + Number.parseFloat(cs.animationDelay.split(',')[i] ?? '0') * (cs.animationDelay.split(',')[i]?.endsWith('ms') ? 1 : 1000)))
      if (cs.animationName === 'none' || !total) {
        resolve()
        return
      }
      let timer = 0
      function onEnd(e: Event) {
        if (e.target === el)
          done()
      }
      function done() {
        clearTimeout(timer)
        el.removeEventListener('animationend', onEnd)
        resolve()
      }
      timer = window.setTimeout(done, total + 60)
      el.addEventListener('animationend', onEnd)
    })
  })
}

/**
 * Cancels Bootstrap's first hide, plays the AAPM exit on `targets`, then hides for real.
 * `owner` is the element the Bootstrap instance belongs to.
 */
function deferHide(e: Event, owner: Element, component: keyof Bs, targets: Element[]) {
  if (letGo.has(owner)) {
    letGo.delete(owner)
    return
  }
  const instance = bs()[component]?.getInstance(owner)
  if (!instance || !targets.length)
    return
  e.preventDefault()
  targets.forEach(t => setState(t, 'closed'))
  void Promise.all(targets.map(afterExit)).then(() => {
    letGo.add(owner)
    instance.hide()
  })
}

/** The open/closed height the reka disclosure keyframes read. */
function measure(el: HTMLElement) {
  const h = `${el.scrollHeight}px`
  el.style.setProperty('--reka-accordion-content-height', h)
  el.style.setProperty('--reka-collapsible-content-height', h)
}

function sideOf(el: Element | null, fallback: string) {
  const p = el?.getAttribute('data-popper-placement') ?? el?.getAttribute('data-bs-placement') ?? fallback
  return p.split('-')[0]!.replace('start', 'left').replace('end', 'right')
}

function menuOf(toggle: Element) {
  return toggle.parentElement?.querySelector<HTMLElement>(':scope > .dropdown-menu') ?? null
}

function wireEvents() {
  const on = (type: string, fn: (e: Event, target: HTMLElement) => void) =>
    document.addEventListener(type, e => e.target instanceof HTMLElement && fn(e, e.target))

  // Menus: open state, side, cascade and the sliding pill on the highlighted item
  on('show.bs.dropdown', (_e, toggle) => {
    const menu = menuOf(toggle)
    if (!menu)
      return
    tagTree(menu)
    const wrap = toggle.closest('.dropup, .dropstart, .dropend')
    menu.setAttribute('data-side', wrap?.classList.contains('dropup') ? 'top' : wrap?.classList.contains('dropstart') ? 'left' : wrap?.classList.contains('dropend') ? 'right' : 'bottom')
    setState(menu, 'open')
    enhanceMenu(menu)
    cascadeMenu(menu)
  })
  on('hide.bs.dropdown', (e, toggle) => {
    const menu = menuOf(toggle)
    if (menu)
      deferHide(e, toggle, 'Dropdown', [menu])
  })
  on('hidden.bs.dropdown', (_e, toggle) => {
    const menu = menuOf(toggle)
    menu?.querySelectorAll('[data-highlighted]').forEach(i => i.removeAttribute('data-highlighted'))
  })
  const highlight = (item: Element | null) => {
    const menu = item?.closest<HTMLElement>('.dropdown-menu')
    if (!menu || !item)
      return
    menu.querySelectorAll('[data-highlighted]').forEach(i => i !== item && i.removeAttribute('data-highlighted'))
    item.setAttribute('data-highlighted', '')
    placePill(menu)
  }
  document.addEventListener('pointermove', e => highlight((e.target as Element | null)?.closest?.('.dropdown-item:not(.disabled)') ?? null))
  document.addEventListener('focusin', e => highlight((e.target as Element | null)?.closest?.('.dropdown-item') ?? null))
  document.addEventListener('pointerleave', (e) => {
    const menu = (e.target as Element | null)?.closest?.('.dropdown-menu')
    if (menu instanceof HTMLElement && e.target === menu) {
      menu.querySelectorAll('[data-highlighted]').forEach(i => i.removeAttribute('data-highlighted'))
      placePill(menu)
    }
  }, true)

  // Dialog and sheet
  on('show.bs.modal', (_e, modal) => {
    tagTree(modal)
    modal.querySelectorAll('.modal-content').forEach(c => setState(c, 'open'))
  })
  on('hide.bs.modal', (e, modal) => {
    deferHide(e, modal, 'Modal', [...modal.querySelectorAll('.modal-content'), ...document.querySelectorAll('.modal-backdrop')])
  })
  on('show.bs.offcanvas', (_e, sheet) => {
    tagTree(sheet)
    setState(sheet, 'open')
  })
  on('hide.bs.offcanvas', (e, sheet) => {
    deferHide(e, sheet, 'Offcanvas', [sheet, ...document.querySelectorAll('.offcanvas-backdrop')])
  })

  // Tooltip and popover: Bootstrap creates the tip on show
  const tipOpen = (trigger: HTMLElement, kind: 'Tooltip' | 'Popover') => {
    const tip = bs()[kind]?.getInstance(trigger)?.tip
    if (!tip)
      return
    tagTree(tip)
    const content = kind === 'Tooltip' ? tip.querySelector('.tooltip-inner') : tip
    content?.setAttribute('data-side', sideOf(trigger, kind === 'Tooltip' ? 'top' : 'right'))
    if (content)
      setState(content, kind === 'Tooltip' ? 'delayed-open' : 'open')
  }
  on('inserted.bs.tooltip', (_e, t) => tipOpen(t, 'Tooltip'))
  on('inserted.bs.popover', (_e, t) => tipOpen(t, 'Popover'))
  on('show.bs.tooltip', (_e, t) => tipOpen(t, 'Tooltip'))
  on('show.bs.popover', (_e, t) => tipOpen(t, 'Popover'))
  on('hide.bs.tooltip', (e, t) => {
    const inner = bs().Tooltip?.getInstance(t)?.tip?.querySelector('.tooltip-inner')
    if (inner)
      deferHide(e, t, 'Tooltip', [inner])
  })
  on('hide.bs.popover', (e, t) => {
    const tip = bs().Popover?.getInstance(t)?.tip
    if (tip)
      deferHide(e, t, 'Popover', [tip])
  })

  // Accordion and collapse: the reka keyframes animate height from the measured value
  on('show.bs.collapse', (_e, panel) => {
    if (!panel.matches('.collapse'))
      return
    tagTree(panel)
    requestAnimationFrame(() => measure(panel))
    measure(panel)
    setState(panel, 'open')
    panel.closest('.accordion-item')?.querySelector('.accordion-button')?.setAttribute('data-state', 'open')
  })
  on('hide.bs.collapse', (e, panel) => {
    if (!panel.matches('.collapse'))
      return
    measure(panel)
    panel.closest('.accordion-item')?.querySelector('.accordion-button')?.setAttribute('data-state', 'closed')
    deferHide(e, panel, 'Collapse', [panel])
  })

  // Checked / active / invalid state
  document.addEventListener('change', (e) => {
    const t = e.target
    if (t instanceof HTMLInputElement && t.type === 'radio' && t.name)
      document.querySelectorAll(`input[type="radio"][name="${CSS.escape(t.name)}"]`).forEach(syncState)
    else if (t instanceof Element)
      syncState(t)
  })
  document.addEventListener('input', (e) => {
    if (e.target instanceof Element && e.target.closest('.was-validated'))
      syncState(e.target)
  })

  // Blocked submit (Bootstrap's .needs-validation pattern): same feedback as useBlockedFeedback
  document.addEventListener('submit', (e) => {
    const form = e.target
    if (!(form instanceof HTMLFormElement) || !form.matches('.needs-validation, [data-aapm-validate]') || form.checkValidity())
      return
    e.preventDefault()
    e.stopPropagation()
    form.classList.add('was-validated')
    form.querySelectorAll('.form-control, .form-select, .form-check-input').forEach(syncState)
    const surface = form.closest<HTMLElement>('[role="dialog"], .modal-content') ?? form
    focusFirstInvalid(form)
    void shake(surface)
  }, true)
}

let bridged = false

export function bridgeBootstrap() {
  if (bridged)
    return
  bridged = true
  tagTree(document)
  wireEvents()
  new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'childList') {
        r.addedNodes.forEach((n) => {
          if (!(n instanceof Element))
            return
          tagTree(n)
          if (n.matches('.modal-backdrop, .offcanvas-backdrop'))
            setState(n, 'open')
        })
      }
      else if (r.target instanceof Element && (r.target.matches(ALL) || r.target.matches('.form-control, .form-select, .form-check-input'))) {
        tag(r.target)
      }
    }
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] })
}
