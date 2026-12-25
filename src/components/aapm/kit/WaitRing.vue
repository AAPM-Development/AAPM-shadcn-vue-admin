<script setup lang="ts">
import { computed, useId } from 'vue'

import { WAIT_MARK } from './wait-mark'

/**
 * The mark of every wait, the same as in the ERP (AAPM SVG Animation Kit v2): the emblem with a light on its orbit.
 * `pure` is the emblem alone, for inside a button, where a ring of 20 px would only be noise; on a filled button it
 * takes the colour of the text. It has the size it is given and stands still, but visible, under reduced motion.
 */
withDefaults(defineProps<{ kind?: 'orbit' | 'pure' }>(), { kind: 'orbit' })
const id = `aapm-orbit-${useId().replace(/\W/g, '')}`
const light = computed(() => `url(#${id})`)
</script>

<template>
  <svg v-if="kind === 'orbit'" viewBox="0 0 56 56" fill="none" aria-hidden="true" data-slot="wait-ring" data-kind="orbit" class="shrink-0">
    <defs>
      <linearGradient :id="id" gradientUnits="userSpaceOnUse" x1="4" y1="4" x2="52" y2="52">
        <stop offset="0%" class="wait-from" /><stop offset="100%" class="wait-to" />
      </linearGradient>
    </defs>
    <circle cx="28" cy="28" r="24.2" class="wait-track" stroke-width="1.4" />
    <g class="wait-spin">
      <circle class="wait-arc" pathLength="100" cx="28" cy="28" r="24.2" :stroke="light" stroke-width="1.6" stroke-linecap="round" />
    </g>
    <g class="wait-emblem">
      <g transform="translate(13.65 11.93) scale(.8)" fill-rule="evenodd">
        <path v-for="(d, part) in WAIT_MARK" :key="part" :d="d" :data-part="part" />
      </g>
    </g>
  </svg>
  <svg v-else viewBox="-3 -3 44 46.5" fill="none" fill-rule="evenodd" aria-hidden="true" data-slot="wait-ring" data-kind="pure" class="shrink-0">
    <path v-for="(d, part) in WAIT_MARK" :key="part" :d="d" :data-part="part" />
  </svg>
</template>
