<script setup lang="ts">
import AnimatedBrandMark from '@/components/aapm/animated-brand-mark.vue'
import BrandBumper from '@/components/aapm/brand-bumper.vue'
import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import AutoHeight from '@/components/aapm/motion/auto-height.vue'

import type { RibbonState } from './ribbon'

import AuthRibbon from './AuthRibbon.vue'

/**
 * Auth shell (UI-FND-010). `ribbon` (default) is the AAPM sign-in of the ERP, AAPM App and app.aapm.co.id:
 * one card over the flowing brand ribbon. Steps swap inside the card; ribbon, logo and pause button stay.
 * `panel` is the older two-column layout with the green brand bumper.
 */
withDefaults(defineProps<{
  variant?: 'ribbon' | 'panel'
  /** The form was sent: the ribbon shows the wait. */
  busy?: boolean
  /** Ribbon in one app's colour: a CSS colour or a token name (`--chart-3`). Default: the brand. */
  tone?: string
  /** Words on the brand bumper (`panel` only). */
  words?: string
  /** Render inside a page (demos) instead of filling the viewport. */
  embedded?: boolean
}>(), { variant: 'ribbon', words: 'Selamat datang / kembali.' })
defineSlots<{ default: () => unknown, brand?: () => unknown }>()

const paused = shallowRef(false)
const ribbon = shallowRef<RibbonState>()
/** Served from public/; bound so the compiler leaves the path alone. */
const POWERED_SRC = '/brand/aapm-powered-white.svg'
</script>

<template>
  <div
    data-slot="auth-shell"
    data-aapm-auth
    :data-variant="variant"
    :data-motion-paused="paused || undefined"
    class="group/auth relative isolate grid w-full grid-cols-1"
    :class="[
      embedded ? 'min-h-144 overflow-hidden rounded-2xl ring-1 ring-border/60' : 'min-h-dvh',
      variant === 'panel' ? 'lg:grid-cols-2' : 'bg-(--auth-ground)',
    ]"
  >
    <AuthRibbon v-if="variant === 'ribbon'" :paused="paused" :busy="busy" :tone="tone" @state="ribbon = $event" />
    <BrandBumper v-else size="panel" class="hidden lg:block" identity :words="words">
      <template #identity>
        <p class="flex">
          <AnimatedBrandMark variant="erp-stacked" :paused="paused" on-dark class="aapm-bumper-mark" />
        </p>
      </template>
      <template #bottom>
        <p class="flex items-center justify-center gap-3 text-sm font-semibold text-white">
          Powered by
          <img :src="POWERED_SRC" alt="AAPM" width="112" height="26" class="h-6.5 w-auto">
        </p>
      </template>
    </BrandBumper>

    <main class="flex min-w-0 items-center justify-center px-4 py-14">
      <div v-if="variant === 'ribbon'" data-slot="auth-card" class="auth-card w-full max-w-116 min-w-0 rounded-xl border bg-card text-card-foreground shadow-(--elevation-float)">
        <div class="auth-card-body grid min-w-0 grid-cols-1">
          <div class="flex justify-center">
            <slot name="brand">
              <AnimatedBrandMark variant="erp-stacked" once class="auth-card-mark" />
            </slot>
          </div>
          <AutoHeight class="min-w-0">
            <slot />
          </AutoHeight>
        </div>
        <p class="flex items-center justify-center gap-2.5 border-t px-4 py-3 text-sm text-muted-foreground">
          Powered by
          <img :src="POWERED_SRC" alt="AAPM" width="86" height="20" class="h-5 w-auto opacity-60 brightness-0 dark:opacity-100 dark:brightness-100">
        </p>
      </div>
      <div v-else class="grid w-full max-w-88 min-w-0 grid-cols-1 gap-8 wrap-anywhere">
        <div class="flex justify-center lg:hidden">
          <slot name="brand">
            <AnimatedBrandMark variant="erp" once class="w-[min(72vw,18rem)]" />
          </slot>
        </div>
        <slot />
      </div>
    </main>

    <button
      v-if="variant === 'panel' || ribbon === 'moving' || ribbon === 'resting' || paused"
      type="button"
      data-slot="auth-motion-toggle"
      class="auth-motion-control absolute top-2 right-2 flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground aapm-motion aapm-focus"
      :aria-label="paused ? 'Jalankan animasi latar' : 'Jeda animasi latar'"
      :aria-pressed="paused"
      @click="paused = !paused"
    >
      <AapmIcon :name="paused ? 'submit' : 'hold'" :size="14" />
    </button>
  </div>
</template>

<style>
/* Rhythm follows the height of the window (svh: with the phone's address bar showing), so signing in needs no scroll. */
.auth-card-body {
  gap: clamp(1.25rem, 3.2svh, 2rem);
  padding: clamp(1.5rem, 4.6svh, 2.75rem) clamp(1.25rem, 6vw, 2.75rem) clamp(1.25rem, 3.6svh, 2.25rem);
}
.auth-card-mark {
  width: clamp(8rem, 23svh, 12rem);
}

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
