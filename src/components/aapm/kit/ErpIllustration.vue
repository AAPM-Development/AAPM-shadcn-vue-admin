<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { cn } from '@/lib/utils'

import type { ErpArtwork } from './illustrations'

import { illustrations } from './illustrations'

const props = defineProps<{ name: ErpArtwork, class?: HTMLAttributes['class'] }>()
</script>

<template>
  <img
    data-kit="erp-illustration" :data-artwork="name" :src="illustrations[name]"
    alt="" aria-hidden="true" draggable="false" width="160" height="140"
    :class="cn('pointer-events-none h-auto w-24 max-w-full object-contain select-none', props.class)"
  >
</template>
