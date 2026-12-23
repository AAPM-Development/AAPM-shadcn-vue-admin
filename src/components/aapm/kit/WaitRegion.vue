<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { onScopeDispose, shallowRef, watch } from 'vue'

import { cn } from '@/lib/utils'

import WaitRing from './WaitRing.vue'

/** One region that is being refreshed (a table, a chart, a dialog): what is there stays readable under a veil, and takes no clicks. */
const props = withDefaults(defineProps<{ busy: boolean, label?: string, class?: HTMLAttributes['class'] }>(), { label: 'Memuat data…' })

const shown = shallowRef(false)
let timer: ReturnType<typeof setTimeout> | undefined
watch(() => props.busy, (busy) => {
  clearTimeout(timer)
  if (busy)
    timer = setTimeout(() => (shown.value = true), 300)
  else
    shown.value = false
}, { immediate: true })
onScopeDispose(() => clearTimeout(timer))
</script>

<template>
  <div data-slot="wait-region" :aria-busy="busy || undefined" :class="cn('relative min-w-0', props.class)">
    <div :inert="busy || undefined" class="min-w-0">
      <slot />
    </div>
    <div v-if="shown" role="status" class="absolute inset-0 grid place-items-center rounded-control bg-card/70">
      <span class="sticky top-1/3 bottom-1/3 inline-flex items-center gap-2.5 rounded-full border border-border bg-popover py-1.5 ps-2 pe-4 text-sm font-medium text-popover-foreground shadow-(--shadow-pop)">
        <WaitRing class="size-6" />{{ label }}
      </span>
    </div>
  </div>
</template>
