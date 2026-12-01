/**
 * aapm-motion.js (classic script): starts the AAPM motion runtime on its own and exposes the API as
 * `window.AapmMotion`. Add `data-manual` to the <script> to start it yourself with
 * `AapmMotion.startAapmMotion({ bootstrap: true })`.
 */
import { startAapmMotion } from './index'

export * from './index'

if (!document.currentScript?.hasAttribute('data-manual'))
  startAapmMotion()
