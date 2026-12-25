<script setup lang="ts">
import { useColorMode, useDocumentVisibility, useElementVisibility, useMediaQuery } from '@vueuse/core'

import type { LockupVariant } from './brand/brand-markup'
import type { Mark, Scene, Values } from './brand/live-timeline'

import horizontalWhite from '../../../public/brand/aapm-cloud-erp-horizontal-white.svg?raw'
import horizontal from '../../../public/brand/aapm-cloud-erp-horizontal.svg?raw'
import stackedWhite from '../../../public/brand/aapm-cloud-erp-stacked-white.svg?raw'
import stacked from '../../../public/brand/aapm-cloud-erp-stacked.svg?raw'
import { buildLockupMarkup } from './brand/brand-markup'
import { LIVE_SETTLED, liveTimeline } from './brand/live-timeline'

/**
 * The official AAPM Cloud ERP lockup with the intro of erp.aapm.co.id: the emblem drops in from a
 * large, centred start, the letters rise one by one, the subline follows, one light pass crosses,
 * and the lockup closes in reverse before the 19s loop repeats. Each frame writes transform and
 * opacity only. Reduced motion, `paused`, a hidden tab or an off-screen logo stop the clock; the
 * static render is always the master artwork.
 */
const props = withDefaults(defineProps<{
  variant?: LockupVariant
  onDark?: boolean
  label?: string
  paused?: boolean
  /** Play the intro and stay: no closing, no repeat. For a logo beside something people read or fill in. */
  once?: boolean
}>(), { variant: 'erp', onDark: false, label: 'AAPM Cloud ERP', paused: false })

const mode = useColorMode()
const root = useTemplateRef<HTMLElement>('root')
const visible = useElementVisibility(root)
const documentVisibility = useDocumentVisibility()
const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
const prefix = `aapm-logo-${useId().replace(/[^a-z0-9]/gi, '')}`
const white = computed(() => props.onDark || mode.value === 'dark')
const path = computed(() => `/brand/aapm-cloud-erp-${props.variant === 'erp' ? 'horizontal' : 'stacked'}${white.value ? '-white' : ''}.svg`)
const markup = computed(() => {
  const master = props.variant === 'erp' ? (white.value ? horizontalWhite : horizontal) : (white.value ? stackedWhite : stacked)
  return buildLockupMarkup(master, props.variant, prefix)
})

interface Parts {
  icon: SVGGraphicsElement | null
  fills: SVGElement[]
  letters: SVGElement[]
  subs: SVGElement[]
  light: HTMLElement | null
}
let parts: Parts | null = null
let timeline: ReturnType<typeof liveTimeline> | null = null
let frame = 0
let clock = 0
let last = 0

interface Styled { style: CSSStyleDeclaration }

function apply(el: Styled, v: Values) {
  const moves: string[] = []
  if (v.x !== undefined || v.y !== undefined)
    moves.push(`translate(${v.x ?? 0}px, ${v.y ?? 0}px)`)
  if (v.xPercent !== undefined)
    moves.push(`translateX(${v.xPercent}%)`)
  if (v.rotate !== undefined)
    moves.push(`rotate(${v.rotate}deg)`)
  if (v.scale !== undefined)
    moves.push(`scale(${v.scale})`)
  el.style.transform = moves.join(' ')
  el.style.opacity = v.opacity === undefined ? '' : String(v.opacity)
}

function paint(t: number) {
  if (!parts || !timeline)
    return
  const scene: Scene = timeline.sample(t)
  if (parts.icon)
    apply(parts.icon, scene.icon)
  parts.fills.forEach((el, i) => apply(el, scene.fills[i]!))
  parts.letters.forEach((el, i) => apply(el, scene.letters[i]!))
  parts.subs.forEach((el, i) => apply(el, scene.subs[i]!))
  if (parts.light)
    apply(parts.light, scene.light)
}

function clearStyles() {
  if (!parts)
    return
  for (const el of [parts.icon, ...parts.fills, ...parts.letters, ...parts.subs, parts.light]) {
    if (el) {
      el.style.transform = ''
      el.style.opacity = ''
    }
  }
}

/** The emblem's resting fit, measured on the master: centred and scaled up for the large start. */
function markFrom(icon: SVGGraphicsElement | null, svg: SVGSVGElement | null): Mark {
  const view = svg?.viewBox?.baseVal
  if (!icon || typeof icon.getBBox !== 'function' || !view)
    return { x: 0, y: 0, scale: 1 }
  const f = icon.getBBox()
  if (!f.height)
    return { x: 0, y: 0, scale: 1 }
  return {
    x: view.width / 2 - f.x - f.width / 2,
    y: view.height / 2 - f.y - f.height / 2,
    scale: Math.min(2.5, (view.height * 0.85) / f.height),
  }
}

function halt() {
  if (frame)
    cancelAnimationFrame(frame)
  frame = 0
}

const settled = () => props.once && clock >= LIVE_SETTLED

function tick(now: number) {
  // `once` keeps to real time: on a slow PC the logo must not stand half finished beside a form.
  clock += Math.min(props.once ? 0.5 : 0.1, (now - last) / 1000)
  last = now
  if (settled()) {
    clock = LIVE_SETTLED
    paint(clock)
    halt()
    return
  }
  paint(clock)
  frame = requestAnimationFrame(tick)
}

function sync() {
  const run = !props.paused && !settled() && !reduced.value && documentVisibility.value !== 'hidden' && visible.value && !!timeline
  if (!run) {
    halt()
    return
  }
  if (!frame) {
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }
}

async function compose() {
  halt()
  await nextTick()
  const host = root.value
  if (!host)
    return
  const svg = host.querySelector<SVGSVGElement>('svg')
  const all = <T extends Element>(selector: string) => Array.from(host.querySelectorAll<T>(selector))
  parts = {
    icon: host.querySelector<SVGGraphicsElement>('[data-logo-part="icon"]'),
    fills: all('[data-logo-fill]'),
    letters: all('[data-logo-letter]'),
    subs: all('[data-logo-part="sub"] > *'),
    light: host.querySelector<HTMLElement>('[data-brand-light]'),
  }
  // Scale and rotate around the same points the live site uses (percentages of each part's box).
  if (parts.icon) {
    parts.icon.style.transformBox = 'fill-box'
    parts.icon.style.transformOrigin = '50% 50%'
  }
  parts.fills.forEach((el) => {
    el.style.transformBox = 'fill-box'
    el.style.transformOrigin = '50% 70%'
  })
  parts.letters.forEach((el) => {
    el.style.transformBox = 'fill-box'
    el.style.transformOrigin = '50% 100%'
  })

  if (reduced.value) {
    clearStyles()
    timeline = null
    return
  }
  timeline = liveTimeline(markFrom(parts.icon, svg), {
    fills: parts.fills.length,
    letters: parts.letters.length,
    subs: parts.subs.length,
  })
  paint(clock)
  sync()
}

onMounted(compose)
watch([markup, reduced], compose, { flush: 'post' })
watch(() => [props.paused, documentVisibility.value, visible.value], sync)
onBeforeUnmount(halt)
</script>

<template>
  <span
    ref="root" data-aapm-animated-brand role="img" :aria-label="label" :data-on-dark="white || undefined"
    class="aapm-animated-brand relative inline-grid shrink-0"
    :style="{ '--brand-aspect': variant === 'erp' ? '114.13 / 40.2' : '70.14 / 28.76', '--brand-mask': `url('${path}')` }"
  >
    <!-- Trusted, versioned master SVG; brand-markup.ts only tags and wraps its paths. -->
    <span class="aapm-brand-vector block h-full w-full" v-html="markup" />
    <span class="aapm-brand-gloss pointer-events-none absolute inset-0" aria-hidden="true"><span data-brand-light class="absolute inset-[-25%]" /></span>
  </span>
</template>

<style scoped>
.aapm-animated-brand {
  aspect-ratio: var(--brand-aspect);
}
.aapm-brand-vector :deep(svg) {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.aapm-brand-gloss {
  mask: var(--brand-mask) center / contain no-repeat;
  overflow: hidden;
}
[data-brand-light] {
  opacity: 0;
  background: linear-gradient(110deg, transparent 35%, rgb(255 255 255 / 75%) 48%, transparent 60%);
}
/* White artwork: a white pass would vanish, so the glint takes the brand lime instead. */
[data-on-dark] [data-brand-light] {
  background: linear-gradient(
    110deg,
    transparent 38%,
    color-mix(in oklab, var(--highlight) 80%, transparent) 50%,
    transparent 62%
  );
}
</style>
