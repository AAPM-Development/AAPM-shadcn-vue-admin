<script setup lang="ts">
import type { Ribbon, RibbonState } from './ribbon'

import { mountRibbon } from './ribbon'

/** The brand ribbon behind a sign-in card, a portal or a company picker. The parent is `relative isolate`. */
const props = defineProps<{
  paused?: boolean
  /** Something is on its way: the ribbon flows faster and light runs along it. */
  busy?: boolean
  /** One app's colour instead of the brand's: a CSS colour or a token name (`--chart-3`). */
  tone?: string
}>()
const emit = defineEmits<{ state: [state: RibbonState] }>()

const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
let ribbon: Ribbon | undefined

onMounted(() => {
  ribbon = mountRibbon(canvas.value!, { tone: props.tone, onState: state => emit('state', state) })
  ribbon.pause(!!props.paused)
  ribbon.busy(!!props.busy)
})
onBeforeUnmount(() => ribbon?.stop())
watch(() => props.paused, on => ribbon?.pause(!!on))
watch(() => props.busy, on => ribbon?.busy(!!on))
watch(() => props.tone, tone => ribbon?.wear(tone ?? null))
</script>

<template>
  <canvas ref="canvas" data-slot="auth-ribbon" aria-hidden="true" class="pointer-events-none absolute inset-0 -z-10 size-full" />
</template>
