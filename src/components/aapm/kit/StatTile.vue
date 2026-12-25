<script setup lang="ts">
import type { Component, HTMLAttributes } from 'vue'

import { cn } from '@/lib/utils'

import type { ErpArtwork } from './illustrations'

import EggCorner from './EggCorner.vue'

/** Give the figure priority over the decorative corner on narrow cards. */
const props = withDefaults(defineProps<{
  label: string
  value: string
  note?: string
  illustration?: ErpArtwork
  icon?: Component
  tone?: 'green' | 'teal' | 'blue' | 'amber' | 'red'
  class?: HTMLAttributes['class']
}>(), { note: undefined, illustration: undefined, icon: undefined, tone: 'green' })
defineSlots<{ icon?: () => any }>()
</script>

<template>
  <div data-slot="card" data-kit="stat-tile" :class="cn('@container/stat relative min-w-0 rounded-card bg-card p-4 text-card-foreground shadow-card', props.class)">
    <EggCorner
      v-if="illustration || icon || $slots.icon" :illustration="illustration" :data-tone="tone"
      class="corner [&_svg]:size-6" :class="{ long: value.length > 16 }"
    >
      <slot name="icon">
        <component :is="icon" />
      </slot>
    </EggCorner>
    <div class="figure @container relative min-w-0">
      <p class="text-sm leading-snug text-muted-foreground wrap-anywhere">
        {{ label }}
      </p>
      <p class="font-display text-[clamp(0.875rem,8.4cqi,1.375rem)] leading-tight font-semibold tracking-title numeric" :title="value">
        {{ value }}
      </p>
      <p v-if="note" class="text-xs text-muted-foreground wrap-anywhere">
        {{ note }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.corner + .figure {
  margin-right: 29%;
}
@container stat (width < 16rem) {
  .corner.long {
    display: none;
  }
  .corner.long + .figure {
    margin-right: 0;
  }
}
@container stat (width < 12rem) {
  .corner {
    display: none;
  }
  .corner + .figure {
    margin-right: 0;
  }
}
</style>
