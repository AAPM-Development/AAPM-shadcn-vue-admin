<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { cn } from '@/lib/utils'

/**
 * The columns of a form: four where there is room for them, two in a narrow card or dialog, one on a phone. The form measures its
 * own width, not the window's. Fields end on a column line, so both edges of the form stay straight.
 */
const props = defineProps<{ class?: HTMLAttributes['class'] }>()
</script>

<template>
  <div data-slot="form-grid" class="@container/form min-w-0">
    <div :class="cn('grid grid-cols-[minmax(0,1fr)] items-start gap-x-6 gap-y-5 @min-[25rem]/form:grid-cols-2 @min-[47.5rem]/form:grid-cols-4', props.class)">
      <slot />
    </div>
  </div>
</template>
