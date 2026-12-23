<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import type { ButtonVariants } from '@/components/ui/button'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import WaitRing from './WaitRing.vue'

/** The button that started the work. It keeps its size and its name, shows the wait itself, and cannot be pressed twice. */
const props = withDefaults(defineProps<{
  busy?: boolean
  disabled?: boolean
  type?: 'button' | 'submit' | 'reset'
  variant?: ButtonVariants['variant']
  size?: ButtonVariants['size']
  class?: HTMLAttributes['class']
}>(), { type: 'button' })
</script>

<template>
  <Button :type="type" :variant="variant" :size="size" :disabled="disabled || busy" :aria-busy="busy || undefined" :class="cn('relative', busy && 'disabled:opacity-100', props.class)">
    <span class="inline-flex min-w-0 items-center gap-2" :class="busy && 'opacity-0'"><slot /></span>
    <WaitRing v-if="busy" class="absolute inset-0 m-auto size-5 text-current" />
  </Button>
</template>
