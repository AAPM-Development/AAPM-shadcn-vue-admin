// @vitest-environment happy-dom

import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import { routes } from 'vue-router/auto-routes'

import { KIT_ANCHOR_TAB } from '../kit-anchors'
import KitNavigation from '../kit-navigation.vue'

const ANCHORS = ['shell', 'navigasi-izin', 'konteks', 'remah-roti', 'header-halaman', 'bagian-halaman', 'tab-rute', 'navigasi-bawah', 'lingkup', 'menu-header', 'autentikasi', 'kepadatan']

async function mountKit() {
  const router = createRouter({ history: createMemoryHistory(), routes: [...routes, { path: '/kit', component: KitNavigation }] })
  await router.push('/kit')
  const w = mount(defineComponent({ setup: () => () => h(RouterView) }), { global: { plugins: [router], stubs: { AnimatedBrandMark: true } }, attachTo: document.body })
  await flushPromises()
  return w
}

describe('shell & konteks tab', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('every navigation anchor renders and maps to the shell tab', async () => {
    const w = await mountKit()
    for (const id of ANCHORS) {
      expect(w.find(`[id="${id}"]`).exists(), id).toBe(true)
      expect(KIT_ANCHOR_TAB[id], id).toBe('shell')
    }
    w.unmount()
  })

  it('role switch re-filters the demo menu', async () => {
    const w = await mountKit()
    const menu = () => w.get('#navigasi-izin nav[aria-label="Menu utama"]').text()
    const pick = async (label: string) => {
      await w.findAll('#navigasi-izin [role="radio"]').find(r => r.text().includes(label))!.trigger('click')
      await flushPromises()
    }
    // The demo starts on Manajer farm: users yes, the design-system pages no.
    expect(menu()).toContain('Pengguna')
    expect(menu()).not.toContain('Komponen')
    await pick('Admin')
    expect(menu()).toContain('Komponen')
    await pick('Staf gudang')
    expect(menu()).not.toContain('Pengguna')
    expect(menu()).not.toContain('Komponen')
    expect(menu()).toContain('Tugas')
    expect(w.get('#navigasi-izin').text()).toContain('Staf gudang')
    w.unmount()
  })
})
