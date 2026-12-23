<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { cn } from '@/lib/utils'

/** The end of a form: what is left to know at the start, Cancel and Save at the end. On a phone the buttons share the width. */
const props = defineProps<{ class?: HTMLAttributes['class'] }>()
defineSlots<{ default?: () => any, status?: () => any }>()
</script>

<template>
  <div data-slot="form-actions" :class="cn('@container/actions min-w-0', props.class)">
    <div class="flex flex-wrap items-center justify-end gap-3">
      <div v-if="$slots.status" role="status" class="min-w-0 flex-1 basis-48 text-sm text-muted-foreground">
        <slot name="status" />
      </div>
      <div class="flex flex-1 gap-2 *:flex-1 @min-[25rem]/actions:flex-none @min-[25rem]/actions:*:flex-none">
        <slot />
      </div>
    </div>
  </div>
</template>
