<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { useId } from 'vue'

import { cn } from '@/lib/utils'

/**
 * A list: one white card with its name and tools on top, the rows in their own frame, the pages below. The tools stay in reach under
 * the sticky header while a long list passes beneath them.
 */
const props = withDefaults(defineProps<{
  title: string
  /** Heading level of the title, where the page needs another one. */
  level?: 2 | 3
  class?: HTMLAttributes['class']
}>(), { level: 2 })
defineSlots<{
  default?: () => any
  /** Search and filters, beside the title. */
  tools?: () => any
  /** Columns, export, Add: at the end. */
  actions?: () => any
  /** Pages, or a sum. */
  footer?: () => any
}>()
const id = useId()
</script>

<template>
  <section data-slot="card" data-kit="list-card" :aria-labelledby="id" :class="cn('@container/list grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 rounded-card bg-card p-4 text-card-foreground shadow-card sm:p-6', props.class)">
    <header data-slot="list-tools" class="-mx-1 -my-2 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 bg-card px-1 py-2 @min-[48rem]/list:sticky @min-[48rem]/list:top-(--topbar-height) @min-[48rem]/list:z-10">
      <component :is="`h${level}`" :id="id" class="font-display text-base leading-6 font-semibold tracking-title wrap-anywhere">
        {{ title }}
      </component>
      <div v-if="$slots.tools || $slots.actions" class="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
        <slot name="tools" />
        <slot name="actions" />
      </div>
    </header>
    <slot />
    <footer v-if="$slots.footer" data-slot="list-footer" class="min-w-0">
      <slot name="footer" />
    </footer>
  </section>
</template>
