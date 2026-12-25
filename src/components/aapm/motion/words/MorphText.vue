<script setup lang="ts">
import { morphText } from './text'

/** A short label that becomes the next one; letters both share glide to their new place. */
const props = defineProps<{ text: string }>()
const el = useTemplateRef<HTMLElement>('el')
const first = props.text
watch(() => props.text, next => el.value && morphText(el.value, next), { flush: 'post' })
</script>

<template>
  <span class="inline-grid">
    <span class="sr-only">{{ text }}</span>
    <span v-once ref="el" data-slot="morph-text" aria-hidden="true" class="inline-block whitespace-nowrap">{{ first }}</span>
  </span>
</template>
