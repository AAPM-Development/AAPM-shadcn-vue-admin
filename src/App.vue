<script setup lang="ts">
import { useIsFetching } from '@tanstack/vue-query'
import { MotionConfig } from 'motion-v'

import { notify } from '@/components/aapm/feedback/notify'
import AppToasts from '@/components/aapm/kit/AppToasts.vue'
import { beginWait } from '@/components/aapm/kit/wait'
import { BLUR_FILTERS } from '@/components/aapm/motion/blur-filters'
import Loading from '@/components/loading.vue'
import { useSystemTheme } from '@/composables/use-system-theme'
import { envProblems } from '@/utils/env'

useSystemTheme()

// Any query that takes longer than a moment says so in the corner; pages need no loader of their own.
const fetching = useIsFetching()
let done = () => {}
watch(() => fetching.value > 0, (busy) => {
  done()
  done = busy ? beginWait() : () => {}
})

onMounted(() => {
  if (envProblems.length)
    notify.warning('Pengaturan .env belum lengkap', { description: `Periksa ${envProblems.join(', ')}. Contohnya ada di .env.example.`, duration: 10000 })
})
</script>

<template>
  <AppToasts phone-clearance="var(--shell-clearance)" />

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
