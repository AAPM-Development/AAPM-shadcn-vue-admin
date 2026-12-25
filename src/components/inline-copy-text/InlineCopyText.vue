<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { CheckIcon, CopyIcon } from '@lucide/vue'
import { useClipboard } from '@vueuse/core'

import { cn } from '@/lib/utils'

import type { InlineCopyTextLabels, InlineCopyTextSize, InlineCopyTextVariant } from './variants'

import { inlineCopyTextVariants, resolveInlineCopyTextSize } from './variants'

/** A value that copies itself when pressed: an email, an order number, a document code. */
interface Props {
  value: string
  labels?: InlineCopyTextLabels
  variant?: InlineCopyTextVariant
  size?: InlineCopyTextSize
  class?: HTMLAttributes['class']
}

const props = withDefaults(defineProps<Props>(), {
  labels: () => ({}),
  variant: 'mono-secondary',
  size: 'base',
})

const emit = defineEmits<{ copy: [] }>()

const { copy, copied, isSupported } = useClipboard({ source: () => props.value })

const buttonLabel = computed(() => {
  const label = isSupported.value
    ? props.labels.copyAction ?? 'Salin'
    : props.labels.unsupported ?? 'Peramban ini tidak dapat menyalin otomatis:'
  return label.includes(props.value) ? label : `${label} ${props.value}`
})

async function handleClick() {
  try {
    await copy()
  }
  catch {
    return // the browser refused: no confirmation
  }
  if (copied.value)
    emit('copy')
}
</script>

<template>
  <button
    type="button"
    data-slot="inline-copy-text"
    :disabled="!isSupported"
    :class="cn('group/inline-copy inline-flex min-h-6 max-w-full min-w-0 cursor-pointer items-center gap-1 rounded-sm text-start aapm-focus disabled:cursor-not-allowed disabled:opacity-60', props.class)"
    :aria-label="buttonLabel"
    @click="handleClick"
  >
    <span :class="cn('min-w-0 wrap-anywhere', inlineCopyTextVariants.variant[variant], resolveInlineCopyTextSize(variant, size))">
      <slot>{{ value }}</slot>
    </span>
    <CheckIcon v-if="copied" class="size-3.5 shrink-0" aria-hidden="true" />
    <CopyIcon
      v-else-if="isSupported"
      class="size-3.5 shrink-0 opacity-0 transition-opacity group-hover/inline-copy:opacity-100 group-focus-visible/inline-copy:opacity-100 pointer-coarse:opacity-100"
      aria-hidden="true"
    />
    <span class="sr-only" aria-live="polite">{{ copied ? labels.copied ?? 'Tersalin' : '' }}</span>
  </button>
</template>
