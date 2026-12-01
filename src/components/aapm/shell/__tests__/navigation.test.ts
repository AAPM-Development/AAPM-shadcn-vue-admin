// @vitest-environment happy-dom

import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'

import AppBreadcrumbs from '../AppBreadcrumbs.vue'
import ContextBanner from '../ContextBanner.vue'
import ContextSwitcher from '../ContextSwitcher.vue'
import SafeBack from '../SafeBack.vue'
import ShellSidebar from '../ShellSidebar.vue'
import { createUnsavedGuard } from '../use-unsaved-guard'
import { COMPANIES, makeShell, mountInShell, NAV, READY, unmountAll } from './harness'

const body = () => document.body

describe('shell navigation', () => {
  afterEach(() => {
    unmountAll()
    document.body.innerHTML = ''
  })

  it('sidebar renders groups and marks the active item', () => {
    const { wrapper } = mountInShell(ShellSidebar, { props: { nav: NAV, path: '/settings/account', permissions: READY } })
    expect(wrapper.get('nav').attributes('aria-label')).toBe('Menu utama')
    expect(wrapper.text()).toContain('Operasional')
    expect(wrapper.text()).toContain('Sistem')
    const current = wrapper.get('[aria-current="page"]')
    expect(current.text()).toContain('Akun')
    // The active item's parent starts open.
    expect(wrapper.text()).toContain('Profil')
    expect(wrapper.get('a[href="https://github.com/AAPM-Development"]').attributes('target')).toBe('_blank')
    expect(wrapper.text()).toContain('3')
  })

  it('sidebar shows skeleton while loading and a retry on error', async () => {
    const loading = mountInShell(ShellSidebar, { props: { nav: [], path: '/', permissions: { status: 'loading' } } })
    expect(loading.wrapper.find('[aria-busy="true"]').exists()).toBe(true)
    expect(loading.wrapper.findAll('[data-sidebar="menu-skeleton"]').length).toBeGreaterThan(2)
    loading.wrapper.unmount()

    const onRetry = vi.fn()
    const failed = mountInShell(ShellSidebar, { props: { nav: NAV, path: '/', permissions: { status: 'error', message: 'Izin belum termuat.' }, onRetry } })
    expect(failed.wrapper.text()).toContain('Menu belum lengkap')
    await failed.wrapper.findAll('button').find(b => b.text() === 'Coba lagi')!.trigger('click')
    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('sidebar empty state', () => {
    const { wrapper } = mountInShell(ShellSidebar, { props: { nav: [], path: '/', permissions: READY } })
    expect(wrapper.text()).toContain('Belum ada menu untuk peran Anda.')
  })

  it('drill mode enters a parent and comes back', async () => {
    const { wrapper } = mountInShell(ShellSidebar, { props: { nav: NAV, path: '/dashboard', permissions: READY, mode: 'drill' } })
    expect(wrapper.text()).not.toContain('Akun')
    await wrapper.findAll('button').find(b => b.text().includes('Pengaturan'))!.trigger('click')
    expect(wrapper.text()).toContain('Akun')
    await wrapper.findAll('button').find(b => b.attributes('aria-label') === 'Kembali ke menu utama')!.trigger('click')
    expect(wrapper.text()).toContain('Ringkasan farm')
  })

  it('switcher lists companies and sites and emits change', async () => {
    const onChange = vi.fn()
    const { wrapper } = mountInShell(ContextSwitcher, { props: { scope: { companies: COMPANIES, active: { companyId: 'aapm', siteId: 'farm' } }, onChange } })
    const trigger = wrapper.get('button')
    expect(trigger.text()).toContain('Farm Payakumbuh')
    expect(trigger.attributes('aria-label')).toBe('Konteks: PT Agung Abadi Putra Mandiri · Farm Payakumbuh. Ganti perusahaan atau lokasi')
    await trigger.trigger('click')
    await flushPromises()
    expect(body().textContent).toContain('PT AAPM — Unit Pakan')
    expect(body().querySelector('input')).toBeNull()
    const option = [...body().querySelectorAll('[role="option"]')].find(o => o.textContent?.includes('Pabrik pakan')) as HTMLElement
    option.click()
    await flushPromises()
    expect(onChange).toHaveBeenCalledWith({ companyId: 'pakan', siteId: 'pabrik' })
  })

  it('switcher offers search past seven sites', async () => {
    const many = [{ id: 'c', name: 'PT Banyak', sites: Array.from({ length: 8 }, (_, i) => ({ id: `s${i}`, name: `Lokasi ${i}` })) }]
    const { wrapper } = mountInShell(ContextSwitcher, { props: { scope: { companies: many, active: { companyId: 'c', siteId: 's0' } } } })
    await wrapper.get('button').trigger('click')
    await flushPromises()
    expect(body().querySelector('input')?.getAttribute('placeholder')).toBe('Cari perusahaan atau lokasi…')
  })

  it('single company and site renders a static label', () => {
    const { wrapper } = mountInShell(ContextSwitcher, { props: { scope: { companies: [{ id: 'a', name: 'PT Satu', sites: [{ id: 's', name: 'Kantor' }] }], active: { companyId: 'a', siteId: 's' } } } })
    expect(wrapper.find('button').exists()).toBe(false)
    expect(wrapper.text()).toContain('Kantor')
  })

  it('banner offers reload', async () => {
    const onReload = vi.fn()
    const { wrapper } = mountInShell(ContextBanner, { props: { show: true, onReload } })
    expect(wrapper.get('[role="status"]').text()).toContain('Konteks diubah di tab lain')
    await wrapper.get('button').trigger('click')
    expect(onReload).toHaveBeenCalledOnce()
  })

  it('crumbs render with the last crumb as page', () => {
    const { wrapper } = mountInShell(AppBreadcrumbs, { props: { crumbs: [{ label: 'Pengaturan', to: '/settings' }, { label: 'Akun' }] } })
    expect(wrapper.get('nav').attributes('aria-label')).toBe('Remah roti')
    expect(wrapper.get('a[href="/settings"]').text()).toBe('Pengaturan')
    expect(wrapper.get('[aria-current="page"]').text()).toBe('Akun')
  })

  it('safe back goes to the parent crumb', async () => {
    const navigate = vi.fn()
    const { wrapper } = mountInShell(SafeBack, { shell: makeShell({ navigate }) })
    expect(wrapper.get('button').text()).toContain('Kembali')
    expect(wrapper.get('button').attributes('aria-label')).toBe('Kembali ke Pengaturan')
    await wrapper.get('button').trigger('click')
    await flushPromises()
    expect(navigate).toHaveBeenCalledWith('/settings')
  })

  it('safe back asks before leaving a dirty page', async () => {
    const navigate = vi.fn()
    const guard = createUnsavedGuard()
    guard.register(ref(true))
    const { wrapper } = mountInShell(SafeBack, { shell: makeShell({ navigate }), guard })
    await wrapper.get('button').trigger('click')
    await nextTick()
    expect(guard.open.value).toBe(true)
    expect(navigate).not.toHaveBeenCalled()
    guard.resolve(true)
    await flushPromises()
    expect(navigate).toHaveBeenCalledWith('/settings')
  })
})
