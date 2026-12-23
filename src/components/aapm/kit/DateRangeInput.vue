<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { useId, watch } from 'vue'

import { cn } from '@/lib/utils'

import DateInput from './DateInput.vue'

/** From and to. Two separate dates that keep their order: choosing a start after the end moves the end along. */
const props = withDefaults(defineProps<{
  label: string
  startLabel?: string
  endLabel?: string
  /** Names of the two values in a normal form. */
  startName?: string
  endName?: string
  min?: string | null
  max?: string | null
  disabled?: boolean
  class?: HTMLAttributes['class']
}>(), { startLabel: 'Dari', endLabel: 'Sampai', startName: undefined, endName: undefined, min: undefined, max: undefined })
const start = defineModel<string | null>('start', { default: null })
const end = defineModel<string | null>('end', { default: null })
const id = useId()

watch(start, (from) => {
  if (from && end.value && from > end.value)
    end.value = from
})
</script>

<template>
  <div role="group" :aria-label="label" data-slot="date-range" class="@container/range min-w-0">
    <div :class="cn('grid grid-cols-[minmax(0,1fr)] gap-3 @min-[20rem]/range:grid-cols-2', props.class)">
      <div class="grid min-w-0 gap-2">
        <label :for="`${id}-start`" class="text-sm leading-snug font-medium">{{ startLabel }}</label>
        <DateInput :id="`${id}-start`" v-model="start" :name="startName" :min="min" :max="max" :disabled="disabled" />
      </div>
      <div class="grid min-w-0 gap-2">
        <label :for="`${id}-end`" class="text-sm leading-snug font-medium">{{ endLabel }}</label>
        <DateInput :id="`${id}-end`" v-model="end" :name="endName" :min="start ?? min" :max="max" :disabled="disabled" />
      </div>
    </div>
  </div>
</template>
