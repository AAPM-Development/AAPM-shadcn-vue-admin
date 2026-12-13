/* Progressive enhancement for AAPM web recipes. Import once after mounting a hydrated app. */
;(() => {
  if (typeof document === 'undefined')
    return

  const installation = Symbol.for('aapm.web.runtime')
  if (document[installation])
    return
  document[installation] = true

  const tabsSelector = '[data-aapm-tabs]'
  const triggerSelector = 'button[data-aapm-show-dialog]'
  const dialogSelector = 'dialog[data-aapm-dialog]'
  const states = new WeakMap()
  let sequence = 0

  function idFor(element) {
    if (!element.id) {
      let id
      do {
        id = `aapm-web-${++sequence}`
      } while (document.getElementById(id))
      element.id = id
    }
    return element.id
  }

  function showTab(root, state, pair, user = false) {
    const changed = state.active?.key !== pair.key
    state.active = pair
    for (const item of state.pairs) {
      const selected = item === pair
      item.button.setAttribute('aria-selected', String(selected))
      item.button.tabIndex = selected ? 0 : -1
      item.panel.hidden = !selected
    }
    if (user && changed) {
      root.setAttribute('data-aapm-value', pair.key)
      root.dispatchEvent(new CustomEvent('aapm-change', { bubbles: true, composed: true, detail: { value: pair.key } }))
    }
  }

  function reset(root, state) {
    if (!state)
      return
    states.delete(root)
    state.list.hidden = true
    state.list.removeAttribute('role')
    for (const { button, panel } of state.pairs) {
      button.removeAttribute('role')
      button.removeAttribute('aria-selected')
      button.removeAttribute('aria-controls')
      button.removeAttribute('tabindex')
      panel.removeAttribute('role')
      panel.removeAttribute('aria-labelledby')
      panel.removeAttribute('tabindex')
      panel.hidden = false
    }
  }

  function refreshTabs(root) {
    if (!root.isConnected)
      return
    const list = root.querySelector(':scope > [data-aapm-tab-list]')
    const buttons = list ? [...list.children].filter(child => child.matches('button[data-aapm-tab]')) : []
    const panels = [...root.children].filter(child => child.hasAttribute('data-aapm-panel'))
    const byKey = new Map(panels.map(panel => [panel.dataset.aapmPanel, panel]))
    const pairs = buttons.map(button => ({ key: button.dataset.aapmTab, button, panel: byKey.get(button.dataset.aapmTab) }))
    const enabled = pairs.filter(({ button }) => !button.disabled)
    const previous = states.get(root)
    if (!list || !enabled.length || pairs.length !== panels.length || byKey.size !== panels.length
      || new Set(pairs.map(({ key }) => key)).size !== pairs.length || pairs.some(({ key, panel }) => !key || !panel)) {
      reset(root, previous)
      return
    }
    if (previous && (previous.list !== list || previous.pairs.length !== pairs.length
      || previous.pairs.some((pair, i) => pair.button !== pairs[i].button || pair.panel !== pairs[i].panel))) {
      reset(root, previous)
    }
    const state = { list, pairs, active: undefined }
    for (const { button, panel } of pairs) {
      button.setAttribute('role', 'tab')
      button.setAttribute('aria-controls', idFor(panel))
      panel.setAttribute('role', 'tabpanel')
      panel.setAttribute('aria-labelledby', idFor(button))
      panel.tabIndex = 0
    }
    states.set(root, state)
    list.setAttribute('role', 'tablist')
    showTab(root, state, enabled.find(({ key }) => key === root.dataset.aapmValue) ?? enabled[0])
    list.hidden = false
  }

  function dialogFor(trigger) {
    const modal = document.getElementById(trigger.dataset.aapmShowDialog)
    return modal?.matches(dialogSelector) && typeof modal.showModal === 'function' ? modal : null
  }

  function refreshDialogs() {
    for (const trigger of document.querySelectorAll(triggerSelector)) {
      const dialog = dialogFor(trigger)
      trigger.toggleAttribute('data-aapm-ready', Boolean(dialog))
      if (dialog) {
        trigger.setAttribute('aria-haspopup', 'dialog')
        trigger.setAttribute('aria-controls', dialog.id)
      }
      else {
        trigger.removeAttribute('aria-haspopup')
        trigger.removeAttribute('aria-controls')
      }
    }
  }

  function tabContext(event) {
    const button = event.target instanceof Element ? event.target.closest('button[data-aapm-tab]') : null
    const root = button?.closest(tabsSelector)
    const state = root && states.get(root)
    const pair = state?.pairs.find(item => item.button === button && !button.disabled)
    return pair && { root, state, pair }
  }

  function boot() {
    for (const root of document.querySelectorAll(tabsSelector))
      refreshTabs(root)
    refreshDialogs()

    document.addEventListener('click', (event) => {
      if (event.defaultPrevented || !(event.target instanceof Element))
        return
      const clicked = tabContext(event)
      if (clicked) {
        showTab(clicked.root, clicked.state, clicked.pair, true)
        return
      }
      const trigger = event.target.closest(triggerSelector)
      if (trigger && !trigger.disabled) {
        const modal = dialogFor(trigger)
        if (modal) {
          event.preventDefault()
          if (!modal.open) {
            modal.returnValue = ''
            modal.showModal()
          }
        }
      }
    })

    document.addEventListener('keydown', (event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
        return
      const context = tabContext(event)
      if (!context || !['Home', 'End', 'ArrowLeft', 'ArrowRight'].includes(event.key))
        return
      const { root, state, pair } = context
      const enabled = state.pairs.filter(({ button }) => !button.disabled)
      const rtl = getComputedStyle(state.list).direction === 'rtl'
      const step = (event.key === 'ArrowRight') !== rtl ? 1 : -1
      const index = event.key === 'Home' ? 0 : event.key === 'End' ? enabled.length - 1 : (enabled.indexOf(pair) + step + enabled.length) % enabled.length
      const next = enabled[index]
      event.preventDefault()
      showTab(root, state, next, true)
      next.button.focus()
    })

    const dialogRelated = `${dialogSelector}, ${triggerSelector}`
    const observer = new MutationObserver((changes) => {
      const roots = new Set()
      let dialogsChanged = false
      for (const change of changes) {
        if (change.target instanceof Element) {
          const parent = change.target.closest(tabsSelector)
          if (parent)
            roots.add(parent)
        }
        if (change.type === 'attributes' && change.attributeName === 'data-aapm-show-dialog')
          dialogsChanged = true
        for (const node of [...change.addedNodes, ...change.removedNodes]) {
          if (!(node instanceof Element))
            continue
          if (node.isConnected) {
            if (node.matches(tabsSelector))
              roots.add(node)
            for (const root of node.querySelectorAll(tabsSelector))
              roots.add(root)
          }
          dialogsChanged ||= node.matches(dialogRelated) || Boolean(node.querySelector(dialogRelated))
        }
      }
      for (const root of roots)
        refreshTabs(root)
      if (dialogsChanged)
        refreshDialogs()
    })
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-aapm-value', 'data-aapm-show-dialog', 'disabled'],
    })
  }

  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', boot, { once: true })
  else
    boot()
})()
