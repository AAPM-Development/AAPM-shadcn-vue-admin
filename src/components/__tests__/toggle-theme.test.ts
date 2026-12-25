// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { useColorMode } from '@vueuse/core'
import { beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import ToggleTheme from '../toggle-theme.vue'

const global = { mocks: { $t: (key: string) => key } }

describe('toggleTheme', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('shows the icon of the saved mode, also for system', async () => {
    const { store } = useColorMode()
    const wrapper = mount(ToggleTheme, { global })

    for (const [mode, icon] of [['light', 'lucide-sun'], ['dark', 'lucide-moon'], ['auto', 'lucide-sun-moon']] as const) {
      store.value = mode
      await nextTick()
      expect(wrapper.find('button svg').classes()).toContain(icon)
    }

    wrapper.unmount()
  })

  it('marks the saved mode with aria-checked and saves the chosen one', async () => {
    const { store } = useColorMode()
    store.value = 'auto'
    await nextTick()

    const wrapper = mount(ToggleTheme, { attachTo: document.body, global })
    await wrapper.find('button').trigger('keydown', { key: 'Enter' })
    await nextTick()

    const radios = Array.from(document.body.querySelectorAll<HTMLElement>('[role="menuitemradio"]'))
    expect(radios.map(el => el.textContent?.trim())).toEqual(['theme.light', 'theme.dark', 'theme.system'])
    expect(radios.map(el => el.getAttribute('aria-checked'))).toEqual(['false', 'false', 'true'])

    radios[1]!.click()
    await nextTick()
    expect(store.value).toBe('dark')

    wrapper.unmount()
  })
})
