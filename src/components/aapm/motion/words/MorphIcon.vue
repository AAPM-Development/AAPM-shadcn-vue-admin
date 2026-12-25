<script setup lang="ts">
import type { GlyphName, ShapeName } from './glyphs'
import type { SpringName } from './spring'

import { GLYPHS, SHAPES } from './glyphs'
import { morphPath } from './morph-path'

/** An icon that turns into the next one: play → pause, menu → close, copy → check. Name the control, not the icon. */
const props = withDefaults(defineProps<{
  name: GlyphName | `shape:${ShapeName}`
  size?: number | string
  spring?: SpringName
}>(), { size: 20, spring: 'settle' })

const solid = computed(() => props.name.startsWith('shape:'))
const outline = computed(() => (solid.value ? SHAPES[props.name.slice(6) as ShapeName] : GLYPHS[props.name as GlyphName]))
const path = useTemplateRef<SVGPathElement>('path')
/** The first outline is rendered; from then on the morph owns the attribute. */
const first = outline.value
watch(outline, to => path.value && morphPath(path.value, to, { spring: props.spring }), { flush: 'post' })
</script>

<template>
  <svg
    data-slot="morph-icon" viewBox="0 0 24 24" :width="size" :height="size" aria-hidden="true"
    :fill="solid ? 'currentColor' : 'none'" :stroke="solid ? 'none' : 'currentColor'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
  >
    <path ref="path" :d="first" />
  </svg>
</template>
