// @vitest-environment happy-dom

import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import AuthShell from '../AuthShell.vue'
import BottomNav from '../BottomNav.vue'
import DensityControl from '../DensityControl.vue'
import NotificationPanel from '../NotificationPanel.vue'
import ProfileMenu from '../ProfileMenu.vue'
import ScopePicker from '../ScopePicker.vue'
import { COMPANIES, mountInShell, unmountAll } from './harness'

const body = () => document.body
const links = [
  { label: 'Ringkasan farm', to: '/dashboard', icon: 'dashboard' as const },
  { label: 'Tugas', to: '/tasks', icon: 'tasks' as const },
  { label: 'Asisten AI', to: '/ai-talk', icon: 'ai' as const },
  { label: 'Pengaturan', to: '/settings', icon: 'settings' as const },
]

describe('shell widgets', () => {
  afterEach(() => {
    unmountAll()
    document.body.innerHTML = ''
    vi.unstubAllGlobals()
    delete document.documentElement.dataset.density
  })

  it('bottom nav marks the current page and overflows into Lainnya', async () => {
    const { wrapper } = mountInShell(BottomNav, { props: { items: links, overflow: [{ label: 'Pusat bantuan', to: '/help-center', icon: 'help' }], path: '/tasks/T-1' } })
    const nav = wrapper.get('nav')
    expect(nav.attributes('aria-label')).toBe('Navigasi bawah')
    expect(nav.get('[aria-current="page"]').text()).toContain('Tugas')
    const more = wrapper.findAll('button').find(b => b.text().includes('Lainnya'))!
    await more.trigger('click')
    await flushPromises()
    expect(body().querySelector('[role="dialog"]')?.textContent).toContain('Pusat bantuan')
  })

  it('hides while the on-screen keyboard is open', async () => {
    const viewport = Object.assign(new EventTarget(), { height: 800 })
    vi.stubGlobal('visualViewport', viewport)
    Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
    const { wrapper } = mountInShell(BottomNav, { props: { items: links, overflow: [], path: '/dashboard' } })
    expect(wrapper.get('nav').attributes('aria-hidden')).toBeUndefined()
    viewport.height = 420
    viewport.dispatchEvent(new Event('resize'))
    await nextTick()
    expect(wrapper.get('nav').attributes('aria-hidden')).toBe('true')
    expect(wrapper.get('nav').attributes('inert')).toBeDefined()
    viewport.height = 800
    viewport.dispatchEvent(new Event('resize'))
    await nextTick()
    expect(wrapper.get('nav').attributes('aria-hidden')).toBeUndefined()
  })

  it('scope picker checks, indeterminates and toggles all', async () => {
    const onUpdate = vi.fn()
    const { wrapper } = mountInShell(ScopePicker, { props: { 'companies': COMPANIES, 'modelValue': ['farm'], 'onUpdate:modelValue': onUpdate } })
    expect(wrapper.get('button').text()).toContain('1 lokasi · 1 perusahaan')
    await wrapper.get('button').trigger('click')
    await flushPromises()
    const box = (label: string) => [...body().querySelectorAll('[role="checkbox"]')].find(b => b.getAttribute('aria-label') === label) as HTMLElement
    expect(box('PT Agung Abadi Putra Mandiri').getAttribute('aria-checked')).toBe('mixed')
    expect(box('PT AAPM — Unit Pakan').getAttribute('aria-checked')).toBe('false')
    box('PT Agung Abadi Putra Mandiri').click()
    await flushPromises()
    expect(onUpdate).toHaveBeenLastCalledWith(['farm', 'gudang'])
    box('Semua lokasi').click()
    await flushPromises()
    expect(onUpdate).toHaveBeenLastCalledWith(['farm', 'gudang', 'pabrik'])
    box('Pabrik pakan').click()
    await flushPromises()
    expect(onUpdate).toHaveBeenLastCalledWith(['farm', 'pabrik'])
  })

  it('scope picker summarises all and none', () => {
    const all = mountInShell(ScopePicker, { props: { companies: COMPANIES, modelValue: ['farm', 'gudang', 'pabrik'] } })
    expect(all.wrapper.get('button').text()).toContain('Semua lokasi')
    all.wrapper.unmount()
    const none = mountInShell(ScopePicker, { props: { companies: COMPANIES, modelValue: [] } })
    expect(none.wrapper.get('button').text()).toContain('Pilih lokasi')
  })

  it('notification panel counts unread, empties and emits', async () => {
    const onOpen = vi.fn()
    const onMarkAllRead = vi.fn()
    const items = [
      { id: 'n1', title: 'Koreksi menunggu persetujuan', at: Date.now() - 4 * 60_000, read: false, to: '/x', state: 'work.pending_review' as const },
      { id: 'n2', title: 'Jurnal diposting', at: Date.now() - 3_600_000, read: true },
    ]
    const { wrapper } = mountInShell(NotificationPanel, { props: { items, onOpen, onMarkAllRead } })
    const trigger = wrapper.get('button')
    expect(trigger.attributes('aria-label')).toBe('Notifikasi, 1 belum dibaca')
    expect(trigger.text()).toContain('1')
    await trigger.trigger('click')
    await flushPromises()
    expect(body().textContent).toContain('Koreksi menunggu persetujuan')
    ;([...body().querySelectorAll('button')].find(b => b.textContent?.includes('Tandai semua dibaca')) as HTMLElement).click()
    expect(onMarkAllRead).toHaveBeenCalledOnce()
    ;([...body().querySelectorAll('[data-slot="notification-item"]')][0] as HTMLElement).click()
    expect(onOpen).toHaveBeenCalledWith(items[0])
    wrapper.unmount()

    const empty = mountInShell(NotificationPanel, { props: { items: [] } })
    expect(empty.wrapper.get('button').attributes('aria-label')).toBe('Notifikasi')
    await empty.wrapper.get('button').trigger('click')
    await flushPromises()
    expect(body().textContent).toContain('Belum ada notifikasi.')
  })

  it('profile menu emits intents', async () => {
    const onIntent = vi.fn()
    const { wrapper } = mountInShell(ProfileMenu, { props: { user: { name: 'Pengguna Demo', email: 'pengguna.demo@contoh.test', role: 'Admin' }, onIntent } })
    const trigger = wrapper.get('button')
    expect(trigger.text()).toContain('PD')
    await trigger.trigger('keydown', { key: 'Enter' })
    await flushPromises()
    const items = [...body().querySelectorAll('[role="menuitem"]')]
    expect(items.map(i => i.textContent?.trim())).toEqual(['Profil', 'Pengaturan', 'Keluar'])
    ;(items[2] as HTMLElement).click()
    await flushPromises()
    expect(onIntent).toHaveBeenCalledWith('sign-out')
  })

  it('density control sets the density', async () => {
    const { wrapper } = mountInShell(DensityControl)
    expect(wrapper.text()).toContain('Otomatis')
    const dense = wrapper.findAll('[role="radio"], button').find(b => b.text().includes('Padat'))!
    await dense.trigger('click')
    expect(document.documentElement.dataset.density).toBe('dense')
  })

  it('auth shell puts one card over the brand ribbon; the green panel is the opt-in', () => {
    const { wrapper } = mountInShell(AuthShell, { slots: { default: '<form id="f">form</form>' }, stubs: { AnimatedBrandMark: true } })
    expect(wrapper.get('[data-slot="auth-card"]').find('#f').exists()).toBe(true)
    expect(wrapper.find('[data-slot="auth-ribbon"]').exists()).toBe(true)
    expect(wrapper.find('[data-aapm-bumper]').exists()).toBe(false)
    // No WebGL here: nothing moves, so there is nothing to pause.
    expect(wrapper.find('[data-slot="auth-motion-toggle"]').exists()).toBe(false)
  })

  it('auth shell keeps the two-column brand panel as a variant', () => {
    const { wrapper } = mountInShell(AuthShell, { props: { variant: 'panel', words: 'Selamat datang / kembali.' }, slots: { default: '<form id="f">form</form>' }, stubs: { AnimatedBrandMark: true } })
    // happy-dom reports the brand mark's cancelled infinite animations as unhandled; browsers do not.
    expect(wrapper.find('[data-aapm-auth]').exists()).toBe(true)
    expect(wrapper.find('#f').exists()).toBe(true)
    expect(wrapper.find('[data-aapm-bumper]').exists()).toBe(true)
    expect(wrapper.find('[data-slot="auth-ribbon"]').exists()).toBe(false)
    expect(wrapper.get('button[aria-pressed]').attributes('aria-label')).toBe('Jeda animasi latar')
  })
})
