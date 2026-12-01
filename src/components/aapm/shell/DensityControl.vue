<script setup lang="ts">
import type { Density } from '@/design-system/contracts'

import SegmentedControl from '@/components/aapm/segmented-control.vue'
import { DENSITY_LABEL } from '@/design-system/contracts'

import { useDensity } from './use-density'

/**
 * Density (UI-FND-011): Otomatis keeps the short-screen compaction; Nyaman, Ringkas and Padat set
 * it for every screen. Targets never shrink below 24 px, even when dense.
 */
const { density, setDensity } = useDensity()
const options = (Object.keys(DENSITY_LABEL) as Density[]).map(value => ({ value, label: DENSITY_LABEL[value] }))
const model = computed({ get: () => density.value, set: setDensity })
</script>

<template>
  <SegmentedControl v-model="model" data-slot="density-control" :options="options" label="Kepadatan tampilan" />
</template>
