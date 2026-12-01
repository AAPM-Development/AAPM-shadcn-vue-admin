<script setup lang="ts">
import AnimatedBrandMark from '@/components/aapm/animated-brand-mark.vue'
import BrandBumper from '@/components/aapm/brand-bumper.vue'
import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import Reveal from '@/components/aapm/motion/reveal.vue'

/**
 * Auth shell (UI-FND-010): two columns — the green brand bumper (egg orb, rising words) and the
 * form. Below `lg` the brand panel gives way to the `title` slot above the form. The pause button
 * stops the brand motion for anyone who finds it distracting (hidden when motion is reduced).
 */
withDefaults(defineProps<{
  words?: string
  /** Render inside a page (demos) instead of filling the viewport. */
  embedded?: boolean
}>(), { words: 'Selamat datang / kembali.', embedded: false })
defineSlots<{ default: (p: { paused: boolean }) => unknown, title?: (p: { paused: boolean }) => unknown }>()

const paused = shallowRef(false)
/** Served from public/; bound so the compiler leaves the path alone. */
const POWERED_SRC = '/brand/aapm-powered-white.svg'
</script>

<template>
  <div
    data-slot="auth-shell"
    data-aapm-auth
    :data-motion-paused="paused || undefined"
    class="relative grid w-full lg:grid-cols-2"
    :class="embedded ? 'min-h-144 overflow-hidden rounded-2xl ring-1 ring-border/60' : 'min-h-dvh'"
  >
    <BrandBumper size="panel" class="hidden lg:block" identity :words="words">
      <template #identity>
        <p class="flex">
          <AnimatedBrandMark variant="erp-stacked" :paused="paused" on-dark class="aapm-bumper-mark" />
        </p>
      </template>
      <template #bottom>
        <p class="aapm-auth-powered flex items-center justify-center gap-3 text-sm font-semibold text-white">
          Powered by
          <img :src="POWERED_SRC" alt="AAPM" width="112" height="26" class="h-6.5 w-auto">
        </p>
      </template>
    </BrandBumper>

    <main class="flex min-w-0 items-center justify-center px-4 py-12 sm:px-8">
      <div class="grid w-full max-w-88 min-w-0 grid-cols-1 gap-8 wrap-anywhere">
        <div class="lg:hidden">
          <slot name="title" :paused="paused" />
        </div>
        <Reveal>
          <slot :paused="paused" />
        </Reveal>
      </div>
    </main>
    <button
      type="button"
      data-slot="auth-motion-toggle"
      class="auth-motion-control absolute right-2 bottom-2 flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground aapm-motion aapm-focus"
      :aria-label="paused ? 'Lanjutkan animasi' : 'Jeda animasi'"
      :aria-pressed="paused"
      @click="paused = !paused"
    >
      <AapmIcon :name="paused ? 'submit' : 'hold'" :size="14" />
    </button>
  </div>
</template>

<style>
/* Documented exception (#176): the brand bumper's own keyframes can only be paused from outside
 * the component, and no more specific selector reaches them. */
[data-aapm-auth][data-motion-paused] :is([data-aapm-bumper], [data-aapm-animated-brand]) *,
[data-aapm-auth][data-motion-paused] :is([data-aapm-bumper], [data-aapm-animated-brand])::before,
[data-aapm-auth][data-motion-paused] :is([data-aapm-bumper], [data-aapm-animated-brand]) *::before,
[data-aapm-auth][data-motion-paused] :is([data-aapm-bumper], [data-aapm-animated-brand]) *::after {
  animation-play-state: paused !important;
}
@media (prefers-reduced-motion: reduce) {
  .auth-motion-control {
    display: none;
  }
}
</style>
