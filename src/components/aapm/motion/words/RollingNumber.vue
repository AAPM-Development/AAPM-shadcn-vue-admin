<script setup lang="ts">
import type { Format } from '@number-flow/vue'

import NumberFlow from '@number-flow/vue'

/** Digits that roll from the old figure to the new one, in Indonesian format. For a value that changes while someone looks. */
withDefaults(defineProps<{ value: number, format?: Format, prefix?: string, suffix?: string }>(), { format: undefined })
</script>

<template>
  <NumberFlow :value="value" locales="id-ID" :format="format" :prefix="prefix" :suffix="suffix" class="numeric" />
</template>
