/**
 * aapm-words.js (classic script): starts the attributes on its own and exposes the API as `window.AapmWords`. Add
 * `data-manual` to the <script> to start them yourself with `AapmWords.startAapmWords()`.
 */
import { startAapmWords } from './words'

export * from './words'

if (!document.currentScript?.hasAttribute('data-manual'))
  startAapmWords()
