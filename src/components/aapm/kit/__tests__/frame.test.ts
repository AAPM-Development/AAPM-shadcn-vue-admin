// @vitest-environment happy-dom

import type { VueWrapper } from '@vue/test-utils'

import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import type { NavTreeGroup } from '../nav'

import AppFrame from '../AppFrame.vue'
import NavTree from '../NavTree.vue'

const groups: NavTreeGroup[] = [{ label: 'Operasional', items: [
  { label: 'Beranda', to: '/' },
  { label: 'Pembelian', children: [
    { label: 'Faktur pakan', children: [{ label: 'Daftar', to: '/feed' }, { label: 'Tambah', to: '/feed/add' }] },
    { label: 'Pembayaran', to: '/payments' },
  ] },
] }]

let wrapper: VueWrapper<any> | undefined
beforeEach(() => {
  document.cookie = 'sidebar_state=; max-age=0; path=/'
})
afterEach(() => {
  wrapper?.unmount()
  document.body.innerHTML = ''
  vi.useRealTimers()
})

describe('appFrame', () => {
  const state = () => wrapper!.get('[data-slot="sidebar"]').attributes('data-state')
  const toggle = () => wrapper!.get('[data-slot="menu-toggle"]').trigger('click')

  it('steps back to the rail on a page to fill in, and returns as the user had it', async () => {
    wrapper = mount(AppFrame, { attachTo: document.body })
    expect(state()).toBe('expanded')
    await wrapper.setProps({ focus: true })
    expect(state()).toBe('collapsed')

    await toggle() // opened by hand: for this page only, and not remembered
    expect(state()).toBe('expanded')
    expect(document.cookie).not.toContain('sidebar_state')

    await wrapper.setProps({ focus: false })
    expect(state()).toBe('expanded')
    await toggle()
    expect(document.cookie).toContain('sidebar_state=false')
    await wrapper.setProps({ focus: true })
    await wrapper.setProps({ focus: false })
    expect(state()).toBe('collapsed')
  })

  it('is a dark island beside a light page unless it follows the theme', async () => {
    wrapper = mount(AppFrame, { attachTo: document.body, slots: { menu: '<template #menu="{ panelClass }"><i :data-panel="panelClass" /></template>' } })
    expect(wrapper.find('.dark [data-panel="dark"]').exists()).toBe(true)
    await wrapper.setProps({ sidebar: 'theme' })
    expect(wrapper.find('.dark').exists()).toBe(false)
    expect(wrapper.find('[data-panel=""]').exists()).toBe(true)
  })

  it('has its landmarks', () => {
    wrapper = mount(AppFrame, { attachTo: document.body })
    expect(wrapper.get('a[data-slot="skip-link"]').attributes('href')).toBe('#konten-utama')
    expect(wrapper.get('main').attributes('id')).toBe('konten-utama')
    expect(wrapper.findAll('header')).toHaveLength(1)
  })
})

describe('navTree', () => {
  const panels = () => [...document.querySelectorAll('[data-slot="popover-content"]')]
  const settle = async (ms: number) => {
    await vi.advanceTimersByTimeAsync(ms)
    await nextTick()
  }

  it('opens the groups that hold the open page, and marks only that page', async () => {
    wrapper = mount(NavTree, { props: { groups, current: '/feed/add' }, attachTo: document.body })
    expect(wrapper.findAll('[aria-current="page"]').map(link => link.text())).toEqual(['Tambah'])
    await wrapper.setProps({ current: '/' })
    expect(wrapper.findAll('[aria-current="page"]').map(link => link.text())).toEqual(['Beranda'])
    expect(wrapper.text()).toContain('Tambah') // the user's open group stays open
  })

  it('is plain links without a router', () => {
    wrapper = mount(NavTree, { props: { groups } })
    expect(wrapper.get('a').attributes('href')).toBe('/')
  })

  it('opens groups beside the rail under the pointer, one path at a time, without taking the focus', async () => {
    vi.useFakeTimers()
    wrapper = mount({ components: { NavTree }, data: () => ({ groups }), template: '<div><input id="typing"><NavTree rail :groups="groups" /></div>' }, { attachTo: document.body })
    document.getElementById('typing')!.focus()
    const trigger = wrapper.get('[data-slot="nav-flyout-trigger"]')
    expect(trigger.attributes('aria-label')).toBe('Pembelian')

    await trigger.trigger('pointerenter', { pointerType: 'mouse' })
    await settle(120)
    expect(panels()).toHaveLength(1)
    expect(document.activeElement?.id).toBe('typing')

    const nested = panels()[0]!.querySelector('[data-slot="nav-flyout-trigger"]')!
    nested.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))
    await settle(120)
    expect(panels()).toHaveLength(2)

    await trigger.trigger('pointerleave', { pointerType: 'mouse' })
    await settle(100)
    panels()[1]!.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))
    await settle(1000)
    expect(panels(), 'the pointer went on into the nested panel').toHaveLength(2)
  })

  it('goes to the first page from the keyboard, and back with the left arrow', async () => {
    wrapper = mount(NavTree, { props: { groups, rail: true }, attachTo: document.body })
    const trigger = wrapper.get('[data-slot="nav-flyout-trigger"]')
    ;(trigger.element as HTMLElement).focus()
    await trigger.trigger('keydown', { key: 'Enter' })
    await vi.waitFor(() => expect(document.activeElement?.textContent).toContain('Faktur pakan'))
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    expect(document.activeElement?.textContent).toContain('Pembayaran')
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
    expect(document.activeElement).toBe(trigger.element)
  })
})
