<script setup lang="ts">
import { RadioTowerIcon, SparklesIcon } from '@lucide/vue'

import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

import type { TalkMode } from '../types'

import { TALK_MODES } from '../data/talks'

const type = defineModel<TalkMode>('type', {
  default: 'deep-think',
})

const types = [
  { type: 'deep-think', label: TALK_MODES['deep-think'], icon: SparklesIcon },
  { type: 'online', label: TALK_MODES.online, icon: RadioTowerIcon },
] satisfies { type: TalkMode, label: string, icon: Component }[]
</script>

<template>
  <ToggleGroup v-model="type" type="single" aria-label="Cara menjawab" variant="outline" size="sm">
    <ToggleGroupItem v-for="modelType in types" :key="modelType.type" class="px-4" :value="modelType.type">
      <component :is="modelType.icon" class="size-4 sm:mr-1" />
      <span class="max-sm:sr-only">{{ modelType.label }}</span>
    </ToggleGroupItem>
  </ToggleGroup>
</template>
