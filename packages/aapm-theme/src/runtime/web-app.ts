/** Everything of the web kit that needs a script, installed once per page. Bundled as dist/aapm-web.js. */
import '../web-runtime.js'
import { FIELDS, resetFields, syncField, upgradeField } from './web-fields'
import { clickFrame, FRAME, hoverFrame, keyFrame, PHONE, refreshFrame, resizeFrames } from './web-frame'
import { clickLine, LINES, refreshLines } from './web-lines'
import { FLASH, leavesPage, sendsPage, setWait, showFlash, showToast } from './web-messages'

const UPGRADES: [selector: string, upgrade: (element: HTMLElement) => void][] = [
  [FIELDS, upgradeField],
  [LINES, refreshLines],
  [FRAME, refreshFrame],
  [FLASH, showFlash],
]

/** Also for parts that arrive later: a dialog loaded from the server, a component of another framework. */
function upgrade(root: ParentNode & Node) {
  for (const [selector, run] of UPGRADES) {
    if (root instanceof HTMLElement && root.matches(selector))
      run(root)
    root.querySelectorAll<HTMLElement>(selector).forEach(run)
  }
}

function boot() {
  upgrade(document)

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || !(event.target instanceof Element))
      return
    if (clickLine(event.target, upgradeField) || clickFrame(event.target))
      return
    const said = event.target.closest<HTMLElement>('button[data-aapm-notify]')
    if (said)
      showToast({ tone: said.dataset.aapmNotify, title: said.dataset.title, text: said.dataset.text })
    if (document.querySelector(FRAME) && leavesPage(event))
      setWait(true)
  })
  document.addEventListener('submit', (event) => {
    if (document.querySelector(FRAME) && sendsPage(event))
      setWait(true)
  })
  document.addEventListener('keydown', (event) => {
    if (!event.defaultPrevented && !event.altKey && !event.ctrlKey && !event.metaKey && keyFrame(event))
      event.preventDefault()
  })
  document.addEventListener('pointerover', hoverFrame)
  matchMedia(PHONE).addEventListener('change', resizeFrames)
  document.addEventListener('reset', event => setTimeout(resetFields, 0, event.target as HTMLFormElement))
  document.addEventListener('aapm-toast', event => showToast((event as CustomEvent).detail ?? {}))
  document.addEventListener('aapm-wait', event => setWait(Boolean((event as CustomEvent).detail?.active), (event as CustomEvent).detail?.label))
  addEventListener('pageshow', () => setWait(false)) // back from another page: this one is ready

  new MutationObserver((changes) => {
    for (const change of changes) {
      if (change.type === 'attributes') {
        syncField(change.target as Element)
        continue
      }
      for (const node of change.addedNodes) {
        if (node instanceof HTMLElement && node.isConnected)
          upgrade(node)
      }
    }
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'readonly'] })
}

const INSTALLED = Symbol.for('aapm.web.app')
if (typeof document !== 'undefined' && !(INSTALLED in document)) {
  Object.defineProperty(document, INSTALLED, { value: true })
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', boot, { once: true })
  else
    boot()
}
