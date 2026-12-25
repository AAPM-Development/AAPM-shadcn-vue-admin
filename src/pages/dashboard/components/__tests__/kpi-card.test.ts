// @vitest-environment happy-dom

import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import { heroKpi, kpis } from '../../data/farm-overview'
import KpiCard from '../kpi-card.vue'

describe('dashboard KPI artwork', () => {
  it.each([heroKpi, ...kpis])('keeps the source and drilldown available beside the $key artwork', (kpi) => {
    const card = mount(KpiCard, {
      props: { kpi, hero: kpi === heroKpi },
      global: { stubs: { AnimatedNumber: true, Sparkline: true, SegmentedBar: true } },
    })
    expect(card.get('h3').text()).toBe(kpi.label)
    expect(card.text()).toContain(kpi.stateNote ?? kpi.source)
    expect(card.get('a').attributes('href')).toBe(`#${kpi.drilldown}`)
    expect(card.find('[data-kit="egg-corner"] img[alt=""]').exists()).toBe(true)
    card.unmount()
  })
})
