<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { useId } from 'vue'

import { cn } from '@/lib/utils'

/** One part of a form or a page: a white card with its title, and whatever belongs to it. */
const props = defineProps<{ title?: string, description?: string, class?: HTMLAttributes['class'] }>()
defineSlots<{ default?: () => any, actions?: () => any }>()
const id = useId()
</script>

<template>
  <section data-slot="card" data-kit="form-card" :aria-labelledby="title ? id : undefined" :class="cn('grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 rounded-card bg-card p-4 text-card-foreground shadow-card sm:p-6', props.class)">
    <header v-if="title || $slots.actions" class="flex min-w-0 flex-wrap items-start justify-between gap-x-4 gap-y-2">
      <div class="grid min-w-0 gap-1">
        <h2 v-if="title" :id="id" class="font-display text-base leading-6 font-semibold tracking-title wrap-anywhere">
          {{ title }}
        </h2>
        <p v-if="description" class="max-w-prose text-sm text-pretty text-muted-foreground">
          {{ description }}
        </p>
      </div>
      <div v-if="$slots.actions" class="flex flex-wrap items-center gap-2">
        <slot name="actions" />
      </div>
    </header>
    <slot />
  </section>
</template>
