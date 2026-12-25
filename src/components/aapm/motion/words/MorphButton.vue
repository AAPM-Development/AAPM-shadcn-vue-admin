<script setup lang="ts">
import type { ButtonVariants } from '@/components/ui/button'

import WaitRing from '@/components/aapm/kit/WaitRing.vue'
import { Button } from '@/components/ui/button'

import type { ActionState } from './feedback'

import { setActionState } from './feedback'

/** One button from label to wait to result. `state` follows the real answer of the server, never a timer. */
const props = withDefaults(defineProps<{
  state?: ActionState
  label: string
  busyLabel?: string
  doneLabel?: string
  failedLabel?: string
  variant?: ButtonVariants['variant']
}>(), { state: 'idle', busyLabel: 'Menyimpan…', doneLabel: 'Tersimpan', failedLabel: 'Coba lagi' })

const button = useTemplateRef<{ $el: HTMLElement }>('button')
const first = props.state
watch(() => props.state, next => button.value && setActionState(button.value.$el, next), { flush: 'post' })
</script>

<template>
  <Button
    ref="button" type="button" data-word="morph-button" :data-state="first" :variant="variant" :aria-disabled="state === 'busy' || undefined"
    class="relative overflow-clip"
    @click.capture="state === 'busy' && $event.stopImmediatePropagation()"
  >
    <span data-state-for="idle" :hidden="first !== 'idle'" class="mw-part">{{ label }}</span>
    <span data-state-for="busy" :hidden="first !== 'busy'" class="mw-part"><WaitRing kind="pure" class="size-5" />{{ busyLabel }}</span>
    <span data-state-for="done" :hidden="first !== 'done'" class="mw-part">
      <svg class="mw-draw size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5L10 17.5L19 7" pathLength="1" /></svg>{{ doneLabel }}
    </span>
    <span data-state-for="failed" :hidden="first !== 'failed'" class="mw-part">{{ failedLabel }}</span>
  </Button>
</template>
