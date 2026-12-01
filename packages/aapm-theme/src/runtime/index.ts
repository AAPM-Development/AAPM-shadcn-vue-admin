/**
 * @aapm/theme motion runtime: the Vue template's own motion code, for pages without Vue.
 *
 * Nothing here re-implements an animation. It starts the same modules the app starts
 * (src/plugins/motion/*.module.ts: tab indicator, menu pill + cascade, smooth caret, field shake,
 * radio cards, slider, calendar, layout stability, action icons), mounts the same blur filters
 * (src/components/aapm/motion/blur-filters.ts) and exposes the same functions the Vue components call
 * (`<Reveal>` → hideForEnter / enterWithMotionBlur, `<AnimatedNumber>` → animate + blurDecay).
 * The compiled CSS (aapm-motion.css) carries the same keyframes, keyed to the same `data-slot`
 * / `data-state` attributes. Bootstrap markup is translated to that contract by ./bootstrap.ts.
 */
import { animate, inView } from 'motion-v'

import { blurFiltersMarkup } from '@/components/aapm/motion/blur-filters'
import { AAPM_EASE, prefersReducedMotion } from '@/components/aapm/motion/easing'
import { blurDecay, enterWithMotionBlur, focusFirstInvalid, hideForEnter, shake, shakeField } from '@/components/aapm/motion/motion-blur'
import { isSoundEnabled, setSoundEnabled, sound } from '@/lib/sound'
import { MOTION_MODULE_NAMES, setupMotion } from '@/plugins/motion/setup'

import { bridgeBootstrap } from './bootstrap'

export interface StartOptions {
  /** Translate Bootstrap 5.3 markup to the data-slot contract. Default: when Bootstrap is on the page. */
  bootstrap?: boolean | 'auto'
}

let started = false

function mountBlurFilters() {
  if (document.querySelector('[data-aapm-blur-filters]'))
    return
  document.body.insertAdjacentHTML('afterbegin', blurFiltersMarkup())
}

/**
 * `<div data-aapm-reveal data-aapm-index="1" data-aapm-distance="14">`: the scroll entry of
 * components/aapm/motion/reveal.vue (once, margin 0 0 -6% 0, 60ms stagger per index, no blur).
 */
function reveal(el: HTMLElement) {
  if (el.dataset.aapmRevealed !== undefined)
    return
  el.dataset.aapmRevealed = ''
  const distance = Number(el.dataset.aapmDistance ?? 14)
  const index = Number(el.dataset.aapmIndex ?? 0)
  hideForEnter(el, distance)
  const stop = inView(el, () => {
    void enterWithMotionBlur(el, { distance, blur: 0, delay: index * 0.06 })
    stop()
  }, { margin: '0px 0px -6% 0px' })
}

/**
 * `<span data-aapm-count="6793" data-aapm-decimals="0" data-aapm-suffix=" kg">`: the count-up of
 * components/aapm/motion/animated-number.vue (900ms emphasis, faint vertical blur, final value for
 * screen readers). Formats with Intl for the page language.
 */
function countUp(el: HTMLElement) {
  if (el.dataset.aapmCounted !== undefined)
    return
  el.dataset.aapmCounted = ''
  const value = Number(el.dataset.aapmCount)
  const decimals = Number(el.dataset.aapmDecimals ?? 0)
  const duration = Number(el.dataset.aapmDuration ?? 0.9)
  const suffix = el.dataset.aapmSuffix ?? ''
  const fmt = new Intl.NumberFormat(document.documentElement.lang || undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
  const format = (n: number) => `${fmt.format(n)}${suffix}`
  el.classList.add('numeric')
  const shown = document.createElement('span')
  shown.setAttribute('aria-hidden', 'true')
  const final = document.createElement('span')
  final.className = 'sr-only'
  final.textContent = format(value)
  el.replaceChildren(shown, final)
  if (prefersReducedMotion()) {
    shown.textContent = format(value)
    return
  }
  shown.textContent = format(0)
  const stop = inView(el, () => {
    stop()
    const cancelBlur = blurDecay(el, 'y', 2, duration * 1000)
    animate(0, value, { duration, ease: AAPM_EASE.emphasis, onUpdate: v => (shown.textContent = format(v)), onComplete: cancelBlur })
  })
}

function scanFeatures(root: ParentNode) {
  root.querySelectorAll<HTMLElement>('[data-aapm-reveal]').forEach(reveal)
  root.querySelectorAll<HTMLElement>('[data-aapm-count]').forEach(countUp)
}

export function startAapmMotion(options: StartOptions = {}) {
  if (started || typeof document === 'undefined')
    return
  started = true
  const run = () => {
    document.documentElement.setAttribute('data-aapm-motion', '')
    mountBlurFilters()
    const bs = options.bootstrap ?? 'auto'
    if (bs === true || (bs === 'auto' && ('bootstrap' in window || document.querySelector('link[href*="bootstrap"], .btn, .form-control'))))
      bridgeBootstrap()
    setupMotion()
    scanFeatures(document)
    new MutationObserver((records) => {
      for (const r of records) {
        r.addedNodes.forEach((n) => {
          if (n instanceof Element)
            scanFeatures(n)
        })
      }
    }).observe(document.body, { childList: true, subtree: true })
  }
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', run, { once: true })
  else
    run()
}

export { focusFirstInvalid, isSoundEnabled, MOTION_MODULE_NAMES, setSoundEnabled, shake, shakeField, sound }
