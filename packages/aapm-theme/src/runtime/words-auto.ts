/**
 * aapm-words.js (classic script): starts the attributes on its own and exposes the API as `window.AapmWords`. Add
 * `data-manual` to the <script> to start them yourself with `AapmWords.startAapmWords()`.
 */
import { startAapmWords } from './words-base'

export * from './words-base'

if (!document.currentScript?.hasAttribute('data-manual'))
  startAapmWords()
