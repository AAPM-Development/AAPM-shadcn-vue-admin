// @vitest-environment happy-dom

import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'

import { makeShell } from '@/components/aapm/shell/__tests__/harness'
import { SHELL_KEY } from '@/components/aapm/shell/shell-state'
import { Command, CommandList } from '@/components/ui/command'

import CommandToPage from '../command-to-page.vue'

describe('command menu pages', () => {
  it('command menu lists only permitted pages', async () => {
    const navigate = vi.fn()
    // The shell's nav is already filtered by permission; the command menu must not add pages back.
    const shell = makeShell({ navigate, nav: ref([{ label: 'Operasional', items: [
      { label: 'Ringkasan farm', to: '/dashboard', icon: 'dashboard' },
      { label: 'Repositori sumber', to: 'https://github.com/AAPM-Development', external: true },
    ] }]) })
    const Host = defineComponent({ setup: () => () => h(Command, null, { default: () => h(CommandList, null, { default: () => h(CommandToPage) }) }) })
    const w = mount(Host, { global: { provide: { [SHELL_KEY as symbol]: shell } }, attachTo: document.body })
    const items = w.findAll('[role="option"]')
    expect(items.map(i => i.text())).toEqual(['Ringkasan farm'])
    expect(w.text()).not.toContain('Paket & harga')
    expect(w.text()).toContain('Halaman')
    await items[0]!.trigger('click')
    expect(navigate).toHaveBeenCalledWith('/dashboard')
    w.unmount()
  })
})
