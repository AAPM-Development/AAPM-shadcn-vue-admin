<script setup lang="ts">
import { MotionConfig } from 'motion-v'
import { toast } from 'vue-sonner'
import { z } from 'zod'

import { BLUR_FILTERS } from '@/components/aapm/motion/blur-filters'
import Loading from '@/components/loading.vue'
import { Toaster } from '@/components/ui/sonner'
import { useSystemTheme } from '@/composables/use-system-theme'
import { envError } from '@/utils/env'

useSystemTheme()

onMounted(() => {
  if (envError) {
    const flattenError = z.flattenError(envError)
    toast.error('Env error: you should check your .env file', {
      description: h(
        'pre',
        { class: 'mt-2 rounded-md bg-slate-950 p-4 text-wrap' },
        h('code', { class: 'text-white' }, JSON.stringify(flattenError, null, 2)),
      ),
      duration: 10000,
    })
  }
})
</script>

<template>
  <Toaster />

  <!-- Shared directional motion-blur filters (levels 1–5 = 0.6/1.2/2/3/4px along one axis) -->
  <svg aria-hidden="true" width="0" height="0" class="pointer-events-none absolute size-0 overflow-hidden">
    <filter v-for="f in BLUR_FILTERS" :id="f.id" :key="f.id" :x="f.x" :y="f.y" :width="f.width" :height="f.height" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceGraphic" :stdDeviation="f.stdDeviation" />
    </filter>
  </svg>

  <!-- Subtle motion everywhere; switched off when the OS asks for reduced motion -->
  <MotionConfig reduced-motion="user">
    <Suspense>
      <router-view v-slot="{ Component }">
        <component :is="Component" />
      </router-view>

      <template #fallback>
        <Loading />
      </template>
    </Suspense>
  </MotionConfig>
</template>
