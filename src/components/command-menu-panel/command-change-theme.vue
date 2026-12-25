<script setup lang="ts">
import { CommandGroup, CommandItem } from '@/components/ui/command'
import { useColorModeConfig } from '@/composables/use-color-mode-config'

import CommandItemHasIcon from './command-item-has-icon.vue'

defineEmits<{
  click: []
}>()

const { colorMode, options } = useColorModeConfig()
</script>

<template>
  <CommandGroup :heading="$t('theme.group')">
    <CommandItem v-for="option in options" :key="option.value" :value="option.value" @select="colorMode = option.value, $emit('click')">
      <CommandItemHasIcon :name="$t(option.labelKey)" :icon="option.icon" />
    </CommandItem>
  </CommandGroup>
</template>
