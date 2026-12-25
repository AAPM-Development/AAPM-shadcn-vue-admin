// @vitest-environment happy-dom

import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'

import { makeShell } from '@/components/aapm/shell/__tests__/harness'
import { SHELL_KEY } from '@/components/aapm/shell/shell-state'
import { Command, CommandInput, CommandList } from '@/components/ui/command'

import CommandToPage from '../command-to-page.vue'
import CommandMenuPanel from '../index.vue'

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
    expect(navigate).toHaveBeenCalledExactlyOnceWith('/dashboard')
    w.unmount()
  })

  it.each(['Ringkasan farm', 'theme.light'])('choosing "%s" closes the menu', async (name) => {
    const shell = makeShell({ navigate: vi.fn(), nav: ref([{ label: 'Operasional', items: [{ label: 'Ringkasan farm', to: '/dashboard', icon: 'dashboard' }] }]) })
    const w = mount(CommandMenuPanel, { global: { provide: { [SHELL_KEY as symbol]: shell }, mocks: { $t: (key: string) => key } }, attachTo: document.body })
    await w.get('button').trigger('click')
    await flushPromises()
    const option = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(o => o.textContent?.includes(name))
    expect(option).toBeDefined()
    option!.click()
    await flushPromises()
    expect(document.querySelector('[role="dialog"][data-state="open"]')).toBeNull()
    w.unmount()
  })

  it('keeps a result highlighted when the shrinking list slips away from a resting pointer', async () => {
    const shell = makeShell({ navigate: vi.fn(), nav: ref([{ label: 'Operasional', items: ['Ringkasan farm', 'Tugas'].map(label => ({ label, to: `/${label}`, icon: 'view' as const })) }]) })
    const Host = defineComponent({ setup: () => () => h(Command, null, { default: () => [h(CommandInput), h(CommandList, null, { default: () => h(CommandToPage) })] }) })
    const w = mount(Host, { global: { provide: { [SHELL_KEY as symbol]: shell } }, attachTo: document.body })
    await w.get('input').setValue('Tu')
    await flushPromises()
    await w.get('[data-slot="command"]').trigger('pointerleave')
    await flushPromises()
    expect(w.findAll('[role="option"][data-highlighted]').map(o => o.text())).toEqual(['Tugas'])
    w.unmount()
  })
})
