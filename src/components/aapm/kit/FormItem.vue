<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { computed, useId } from 'vue'

import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

/**
 * A field with its name above it and its hint or error below it. Give the control what the slot hands over and everything is tied
 * together, also for a screen reader:
 *
 *   <FormItem label="Tanggal" span="short" required :error="errors.date" v-slot="field">
 *     <Input v-bind="field" v-model="date" />
 *   </FormItem>
 *
 * The names of one row share a line, so a name on two lines moves the whole row and not one field.
 */
const props = withDefaults(defineProps<{
  label: string
  hint?: string
  error?: string | null
  required?: boolean
  /** `short`: a date, an amount, a yes or no. `normal`: most fields. `full`: a note. */
  span?: 'short' | 'normal' | 'full'
  id?: string
  class?: HTMLAttributes['class']
}>(), { hint: undefined, error: undefined, span: 'normal', id: undefined })

const own = useId()
const id = computed(() => props.id ?? own)
const field = computed(() => ({
  'id': id.value,
  'aria-describedby': props.error ? `${id.value}-error` : props.hint ? `${id.value}-hint` : undefined,
  'aria-invalid': props.error ? 'true' as const : undefined,
  'aria-required': props.required ? 'true' as const : undefined,
}))
const SPAN = { short: '', normal: 'col-span-full @min-[47.5rem]/form:col-span-2', full: 'col-span-full' }
</script>

<template>
  <div data-slot="form-item" :data-invalid="error ? '' : undefined" :class="cn('row-span-2 grid min-w-0 grid-rows-subgrid gap-y-2', SPAN[span], props.class)">
    <Label :for="id" class="self-end leading-snug wrap-anywhere">
      <span>{{ label }}<span v-if="required" class="text-destructive" aria-hidden="true"> *</span></span>
    </Label>
    <div class="grid min-w-0 content-start gap-1.5 [&_[data-slot=native-select-wrapper]]:w-full [&_[data-slot=select-trigger]]:w-full">
      <slot v-bind="field" />
      <p v-if="error" :id="`${id}-error`" role="alert" data-slot="field-error" class="text-sm text-destructive wrap-anywhere">
        {{ error }}
      </p>
      <p v-else-if="hint" :id="`${id}-hint`" class="text-sm text-muted-foreground wrap-anywhere">
        {{ hint }}
      </p>
    </div>
  </div>
</template>
