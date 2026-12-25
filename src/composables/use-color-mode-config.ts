import type { BasicColorSchema } from '@vueuse/core'
import type { Component } from 'vue'

import { MoonIcon, SunIcon, SunMoonIcon } from '@lucide/vue'
import { useColorMode } from '@vueuse/core'
import { computed } from 'vue'

export interface ColorModeOption {
  value: BasicColorSchema
  labelKey: string
  icon: Component
}

export const COLOR_MODE_OPTIONS: readonly ColorModeOption[] = [
  { value: 'light', labelKey: 'theme.light', icon: SunIcon },
  { value: 'dark', labelKey: 'theme.dark', icon: MoonIcon },
  { value: 'auto', labelKey: 'theme.system', icon: SunMoonIcon },
]

/** The light, dark and system choices, and the one the user saved: `auto` stays `auto` here, useColorMode() resolves it. */
export function useColorModeConfig() {
  const { store: colorMode } = useColorMode()
  const activeIcon = computed(() => COLOR_MODE_OPTIONS.find(option => option.value === colorMode.value)?.icon ?? SunMoonIcon)

  return { colorMode, options: COLOR_MODE_OPTIONS, activeIcon }
}
