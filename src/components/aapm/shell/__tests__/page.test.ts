// @vitest-environment happy-dom

import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'

import PageHeader from '../PageHeader.vue'
import RouteTabs from '../RouteTabs.vue'
import SectionNav from '../SectionNav.vue'
import { mountInShell, unmountAll } from './harness'

const scrollToAnchorWhenStable = vi.fn(() => Promise.resolve(0))
vi.mock('@/composables/use-anchor-scroll', () => ({ scrollToAnchorWhenStable: (...a: unknown[]) => scrollToAnchorWhenStable(...(a as [])) }))

type IOCallback = (entries: { target: Element, isIntersecting: boolean }[]) => void
let observe: IOCallback = () => {}
class FakeObserver {
  constructor(cb: IOCallback) {
    observe = cb
  }

  observe() {}
  disconnect() {}
}

describe('page header', () => {
  afterEach(() => {
    unmountAll()
    document.body.innerHTML = ''
  })

  it('page header shows title, state and emits action intents', async () => {
    const onAction = vi.fn()
    const { wrapper } = mountInShell(PageHeader, { props: {
      title: 'Penerimaan barang',
      description: 'Daftar penerimaan standard',
      eyebrow: 'Gudang pakan',
      state: 'work.pending_review',
      actions: [{ label: 'Buat penerimaan', intent: 'create', icon: 'add', primary: true }],
      onAction,
    } })
    expect(wrapper.get('h1').text()).toBe('Penerimaan barang')
    expect(wrapper.text()).toContain('Gudang pakan')
    expect(wrapper.find('[data-semantic-state="work.pending_review"]').exists()).toBe(true)
    await wrapper.findAll('button').find(b => b.text().includes('Buat penerimaan'))!.trigger('click')
    expect(onAction).toHaveBeenCalledWith('create')
  })

  it('secondary actions move to the overflow menu', async () => {
    const onAction = vi.fn()
    const { wrapper } = mountInShell(PageHeader, { props: {
      title: 'Penerimaan barang',
      actions: [
        { label: 'Buat penerimaan', intent: 'create', primary: true },
        { label: 'Ekspor', intent: 'export' },
        { label: 'Cetak rekap', intent: 'print', availability: { state: 'disabled', reason: 'Belum ada data periode ini' } },
      ],
      onAction,
    } })
    // On wider screens the secondary actions sit next to the primary one …
    expect(wrapper.get('[data-slot="page-actions-inline"]').classes()).toEqual(expect.arrayContaining(['hidden', 'sm:flex']))
    // … and below sm they live in "Aksi lain".
    const more = wrapper.get('button[aria-label="Aksi lain"]')
    expect(more.element.closest('[data-slot="page-actions-overflow"]')!.className).toContain('sm:hidden')
    await more.trigger('keydown', { key: 'Enter' })
    await flushPromises()
    const items = [...document.querySelectorAll('[role="menuitem"]')]
    expect(items.map(i => i.textContent)).toEqual([expect.stringContaining('Ekspor'), expect.stringContaining('Cetak rekap')])
    expect(items[1]!.getAttribute('aria-disabled')).toBe('true')
    expect(items[1]!.textContent).toContain('Belum ada data periode ini')
    ;(items[0] as HTMLElement).click()
    await flushPromises()
    expect(onAction).toHaveBeenCalledWith('export')
  })
})

describe('section nav', () => {
  beforeEach(() => {
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    scrollToAnchorWhenStable.mockClear()
  })
  afterEach(() => {
    unmountAll()
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  it('section nav marks the visible section and scrolls on click', async () => {
    document.body.insertAdjacentHTML('beforeend', '<section id="ringkasan"></section><section id="baris"></section>')
    const { wrapper } = mountInShell(SectionNav, { props: { items: [{ id: 'ringkasan', label: 'Ringkasan' }, { id: 'baris', label: 'Baris barang' }] } })
    expect(wrapper.get('nav').attributes('aria-label')).toBe('Bagian halaman')
    expect(wrapper.get('[aria-current="location"]').text()).toBe('Ringkasan')
    observe([{ target: document.getElementById('baris')!, isIntersecting: true }])
    await nextTick()
    expect(wrapper.get('[aria-current="location"]').text()).toBe('Baris barang')
    await wrapper.get('a[href="#ringkasan"]').trigger('click')
    expect(scrollToAnchorWhenStable).toHaveBeenCalledWith('ringkasan', expect.anything())
    expect(location.hash).toBe('#ringkasan')
  })
})

describe('route tabs', () => {
  afterEach(() => {
    unmountAll()
    document.body.innerHTML = ''
  })

  it('route tabs follow ?tab= and fall back to the first tab', async () => {
    const Page = defineComponent({
      setup: () => () => h(RouteTabs, { items: [{ value: 'ringkasan', label: 'Ringkasan' }, { value: 'riwayat', label: 'Riwayat' }] }, {
        ringkasan: () => h('p', { id: 'p-ringkasan' }, 'isi ringkasan'),
        riwayat: () => h('p', { id: 'p-riwayat' }, 'isi riwayat'),
      }),
    })
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/doc', component: Page }] })
    await router.push('/doc?tab=tidak-ada&x=1')
    const w = mount(defineComponent({ setup: () => () => h(RouterView) }), { global: { plugins: [router] }, attachTo: document.body })
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ tab: 'ringkasan', x: '1' })
    expect(w.find('#p-ringkasan').exists()).toBe(true)

    await router.push('/doc?tab=riwayat')
    await flushPromises()
    expect(w.find('#p-riwayat').exists()).toBe(true)
    expect(w.get('[role="tab"][aria-selected="true"]').text()).toBe('Riwayat')

    const first = w.findAll('[role="tab"]')[0]!
    await first.trigger('mousedown', { button: 0 })
    await first.trigger('pointerdown', { button: 0 })
    await first.trigger('focus')
    await first.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query.tab).toBe('ringkasan')
    router.back()
    await flushPromises()
    await new Promise(r => setTimeout(r, 0))
    await flushPromises()
    expect(router.currentRoute.value.query.tab).toBe('riwayat')
  })
})
