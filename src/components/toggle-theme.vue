<script setup lang="ts">
import type { BasicColorSchema } from '@vueuse/core'

import { useColorMode } from '@vueuse/core'

import { revealFrom } from '@/components/aapm/motion/words/flip'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { useColorModeConfig } from '@/composables/use-color-mode-config'

const { colorMode, options, activeIcon } = useColorModeConfig()
const { state, system } = useColorMode()
const trigger = useTemplateRef<{ $el: HTMLElement }>('trigger')

/** The page opens in its new theme from the button that changed it. A choice that looks the same just changes. */
function choose(mode: BasicColorSchema) {
  const change = async () => {
    colorMode.value = mode
    await nextTick()
  }
  const button = trigger.value?.$el
  void (button && (mode === 'auto' ? system.value : mode) !== state.value ? revealFrom(button, change) : change())
}
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <Button
        ref="trigger"
        variant="outline"
        size="icon-sm"
        :aria-label="$t('theme.toggle')"
        :title="$t('theme.toggle')"
      >
        <component :is="activeIcon" />
        <span class="sr-only">{{ $t('theme.toggle') }}</span>
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuRadioGroup :model-value="colorMode" @update:model-value="choose($event as BasicColorSchema)">
        <DropdownMenuRadioItem v-for="option in options" :key="option.value" :value="option.value">
          <component :is="option.icon" />
          {{ $t(option.labelKey) }}
        </DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
