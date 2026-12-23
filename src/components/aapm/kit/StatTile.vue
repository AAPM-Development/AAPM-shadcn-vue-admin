<script setup lang="ts">
import type { Component, HTMLAttributes } from 'vue'

import { cn } from '@/lib/utils'

/**
 * One figure: a toned icon, what it is, how much. The whole amount stays readable down to a 320px screen: the figure gets smaller
 * with the tile, never cut and never folded in the middle of a number.
 */
const props = withDefaults(defineProps<{
  label: string
  value: string
  note?: string
  icon?: Component
  tone?: 'green' | 'teal' | 'blue' | 'amber' | 'red'
  class?: HTMLAttributes['class']
}>(), { note: undefined, icon: undefined, tone: 'green' })
defineSlots<{ icon?: () => any }>()
const TONES = {
  green: 'bg-(--tone-green-bg) text-(--tone-green-fg)',
  teal: 'bg-(--tone-teal-bg) text-(--tone-teal-fg)',
  blue: 'bg-(--tone-blue-bg) text-(--tone-blue-fg)',
  amber: 'bg-(--tone-amber-bg) text-(--tone-amber-fg)',
  red: 'bg-(--tone-red-bg) text-(--tone-red-fg)',
}
</script>

<template>
  <div data-slot="card" data-kit="stat-tile" :class="cn('@container/stat min-w-0 rounded-card bg-card p-4 text-card-foreground shadow-card', props.class)">
    <div class="flex min-w-0 items-start gap-3">
      <span v-if="icon || $slots.icon" class="hidden size-10 shrink-0 place-items-center rounded-control [&_svg]:size-5 @min-[13rem]/stat:grid" :class="TONES[tone]" aria-hidden="true">
        <slot name="icon"><component :is="icon" /></slot>
      </span>
      <div class="@container min-w-0 flex-1">
        <p class="text-sm leading-snug text-muted-foreground wrap-anywhere">
          {{ label }}
        </p>
        <p class="font-display text-[clamp(0.875rem,8.4cqi,1.375rem)] leading-tight font-semibold tracking-title whitespace-nowrap numeric" :title="value">
          {{ value }}
        </p>
        <p v-if="note" class="text-xs text-muted-foreground wrap-anywhere">
          {{ note }}
        </p>
      </div>
    </div>
  </div>
</template>
