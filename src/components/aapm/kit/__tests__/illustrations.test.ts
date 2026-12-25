// @vitest-environment happy-dom

import * as kit from '@aapm/ui-vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import StateView from '../../erp/state-view.vue'

const figure = { label: 'Total faktur', value: 'Rp 12.594.727.350,49', note: '12 faktur' }

describe('portable ERP illustrations', () => {
  it('keeps the full KPI and its note separate from the decorative corner', () => {
    const tile = mount(kit.StatTile, { props: { ...figure, illustration: 'pembelian', tone: 'blue' } })
    expect(tile.text()).toContain(figure.value)
    expect(tile.text()).toContain(figure.note)
    const corner = tile.get('[data-kit="egg-corner"]')
    expect(corner.attributes('aria-hidden')).toBe('true')
    expect(corner.attributes('data-tone')).toBe('blue')
    expect(corner.get('img').attributes('alt')).toBe('')
  })

  it('preserves plain tiles and the icon slot without drawing a second marker', () => {
    expect(mount(kit.StatTile, { props: figure }).find('[data-kit="egg-corner"]').exists()).toBe(false)
    const tile = mount(kit.StatTile, { props: figure, slots: { icon: '<b>!</b>' } })
    expect(tile.get('[aria-hidden="true"] b').text()).toBe('!')
    expect(tile.find('img').exists()).toBe(false)
  })

  it('exports a report banner with a real heading and interchangeable area artwork', async () => {
    expect(kit).toHaveProperty('ErpBanner')
    const banner = mount(kit.ErpBanner, { props: { title: 'Laporan produksi' } })
    expect(banner.get('h2').text()).toBe('Laporan produksi')
    const report = banner.get('img').attributes('src')
    expect(banner.get('img').attributes('data-artwork')).toBe('laporan')
    await banner.setProps({ area: 'gudang' })
    expect(banner.get('img').attributes('src')).not.toBe(report)
    expect(banner.attributes('data-tone')).toBe('blue')
  })

  it('uses the public empty illustration and keeps the recovery action and job progress', async () => {
    expect(kit).toHaveProperty('ErpIllustration')
    const state = mount(StateView, { props: { state: 'empty' } })
    expect(state.getComponent(kit.ErpIllustration).props('name')).toBe('kosong')
    await state.get('button').trigger('click')
    expect(state.emitted('action')).toEqual([['empty']])
    await state.setProps({ state: 'job' })
    expect(state.getComponent(kit.ErpIllustration).props('name')).toBe('laporan')
    expect(state.attributes('aria-busy')).toBe('true')
    await state.setProps({ state: 'loading' })
    expect(state.find('img').exists()).toBe(false)
  })
})
