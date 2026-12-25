// @vitest-environment happy-dom
import { MoonIcon, SunIcon, SunMoonIcon } from '@lucide/vue'
import { beforeEach, describe, expect, it } from 'vitest'

import en from '@/plugins/i18n/en.json'
import id from '@/plugins/i18n/id.json'

import { COLOR_MODE_OPTIONS, useColorModeConfig } from '../use-color-mode-config'

describe('useColorModeConfig', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('offers light, dark and system, each with a label in every language', () => {
    expect(COLOR_MODE_OPTIONS.map(option => option.value)).toEqual(['light', 'dark', 'auto'])
    for (const messages of [id, en]) {
      const labels = COLOR_MODE_OPTIONS.map(option => messages.theme[option.labelKey.split('.')[1] as keyof typeof messages.theme])
      expect(labels.every(Boolean)).toBe(true)
    }
  })

  it('keeps the saved mode, so system is not shown as light or dark', () => {
    const { colorMode, activeIcon } = useColorModeConfig()

    colorMode.value = 'light'
    expect(activeIcon.value).toBe(SunIcon)

    colorMode.value = 'dark'
    expect(activeIcon.value).toBe(MoonIcon)

    colorMode.value = 'auto'
    expect(colorMode.value).toBe('auto')
    expect(activeIcon.value).toBe(SunMoonIcon)
  })
})
