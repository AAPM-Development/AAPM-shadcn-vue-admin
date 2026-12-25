<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { cn } from '@/lib/utils'

import type { ErpArea } from './illustrations'

import EggCorner from './EggCorner.vue'
import { areaTones } from './illustrations'

const props = withDefaults(defineProps<{
  title: string
  area?: ErpArea
  description?: string
  level?: 1 | 2 | 3
  class?: HTMLAttributes['class']
}>(), { area: 'laporan', level: 2 })
</script>

<template>
  <div data-kit="erp-banner" :data-tone="areaTones[area]" :class="cn('banner relative flex min-h-34 w-full min-w-0 items-center rounded-card p-5 pr-[30%]', props.class)">
    <EggCorner :illustration="area" />
    <div class="relative min-w-0 space-y-1 wrap-anywhere">
      <component :is="`h${level}`" class="font-display text-2xl leading-tight font-semibold tracking-title text-balance">
        {{ title }}
      </component>
      <p v-if="description" class="max-w-prose text-sm text-pretty">
        {{ description }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.banner {
  background: linear-gradient(
    100deg,
    color-mix(in oklab, var(--tone-dot) 30%, var(--aapm-brand-digital-ink)),
    color-mix(in oklab, var(--tone-dot) 47%, var(--aapm-brand-digital-ink)) 62%
  );
  color: var(--aapm-core-white);
}
</style>
