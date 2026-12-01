// @vitest-environment happy-dom

import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import { AlertDialog } from '@/components/ui/alert-dialog'
import { provideAppShell } from '@/composables/use-app-shell'
import { useContextStore } from '@/stores/context'

import type { UnsavedGuard } from '../use-unsaved-guard'

import AppShell from '../AppShell.vue'

const Page = { template: '<p id="page">isi</p>' }
let guard: UnsavedGuard

async function mountShell() {
  const router = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/dashboard', component: Page, meta: { title: 'Ringkasan farm', icon: 'dashboard', bottomNav: true } },
    { path: '/tasks', component: Page, meta: { title: 'Tugas', permission: 'tasks.view', bottomNav: true } },
  ] })
  await router.push('/dashboard')
  const Layout = defineComponent({
    setup() {
      guard = provideAppShell().guard
      return () => h(AppShell, null, { 'default': () => h(Page), 'header-end': () => h('span', { id: 'header-end' }, 'tema') })
    },
  })
  return mount(Layout, { global: { plugins: [router] }, attachTo: document.body })
}

describe('app shell', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('shell renders skip link, landmarks and bottom padding', async () => {
    const w = await mountShell()
    await flushPromises()
    const skip = w.get('a[href="#konten-utama"]')
    expect(skip.text()).toBe('Lewati ke konten')
    const main = w.get('main#konten-utama')
    expect(main.attributes('tabindex')).toBe('-1')
    expect(main.classes().join(' ')).toContain('pb-(--shell-clearance)')
    expect(w.find('nav[aria-label="Menu utama"]').exists()).toBe(true)
    expect(w.find('nav[aria-label="Navigasi bawah"]').exists()).toBe(true)
    expect(w.find('nav[aria-label="Remah roti"]').exists()).toBe(true)
    expect(w.find('[data-slot="context-switcher"]').exists()).toBe(true)
    expect(w.find('#header-end').exists()).toBe(true)
    expect(w.find('#page').exists()).toBe(true)
    w.unmount()
  })

  it('switching context asks when dirty', async () => {
    const w = await mountShell()
    await flushPromises()
    guard.register(ref(true))
    const store = useContextStore()
    const before = store.active.siteId

    const pick = async () => {
      await w.get('[data-slot="context-switcher"]').trigger('click')
      await flushPromises()
      ;([...document.querySelectorAll('[role="option"]')].find(o => o.textContent?.includes('Gudang pakan')) as HTMLElement).click()
      await flushPromises()
    }
    await pick()
    const dialog = () => document.querySelector('[role="alertdialog"]')
    expect(dialog()?.textContent).toContain('Perubahan belum disimpan')
    ;([...dialog()!.querySelectorAll('button')].find(b => b.textContent?.includes('Tetap di sini')) as HTMLElement).click()
    await flushPromises()
    expect(store.active.siteId).toBe(before)

    await pick()
    ;([...dialog()!.querySelectorAll('button')].find(b => b.textContent?.includes('Tinggalkan')) as HTMLElement).click()
    await flushPromises()
    expect(store.active.siteId).toBe('gudang-pakan')
    w.unmount()
  })

  it('esc on the unsaved-changes dialog keeps the page and settles the pending switch', async () => {
    const w = await mountShell()
    await flushPromises()
    guard.register(ref(true))
    const pending = guard.confirmDiscard()
    await flushPromises()
    w.findComponent(AlertDialog).vm.$emit('update:open', false)
    await expect(pending).resolves.toBe(false)
    w.unmount()
  })
})
