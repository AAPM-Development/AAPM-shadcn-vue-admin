// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'

import Heatmap from '../heatmap.vue'

const props = {
  rows: ['Kandang A', 'Kandang B'],
  cols: ['W1', 'W2', 'W3'],
  values: [[0.05, 0.08, 0.2], [0.04, 0.3, 0.1]],
  thresholds: [0.05, 0.1, 0.2],
  label: 'Mortalitas mingguan',
  unit: '%',
}

describe('heatmap', () => {
  afterEach(() => document.body.replaceChildren())

  it('is a grid with rows, so every value is read with its row and column', () => {
    const w = mount(Heatmap, { props })
    const rows = w.findAll('[role="grid"] > [role="row"]')
    expect(rows).toHaveLength(3)
    expect(rows[0]!.findAll('[role="columnheader"]')).toHaveLength(4)
    expect(rows[1]!.get('[role="rowheader"]').text()).toBe('Kandang A')
    expect(rows[1]!.findAll('[role="gridcell"]')).toHaveLength(3)
    expect(rows[2]!.findAll('[role="gridcell"]')[1]!.attributes('aria-label')).toBe('Kandang B, W2: 0,30 %')
  })

  it('takes one Tab stop and moves between cells with the arrow keys', async () => {
    const w = mount(Heatmap, { props, attachTo: document.body })
    const stops = () => w.findAll('[role="gridcell"][tabindex="0"]').map(c => c.attributes('aria-label')!.split(':')[0])
    expect(stops()).toEqual(['Kandang A, W1'])

    const press = async (key: string, ctrlKey = false) => {
      const event = new KeyboardEvent('keydown', { key, ctrlKey, bubbles: true, cancelable: true })
      document.activeElement!.dispatchEvent(event)
      await w.vm.$nextTick()
      expect(document.activeElement!.getAttribute('tabindex')).toBe('0')
      return document.activeElement!.getAttribute('aria-label')!.split(':')[0]
    }
    w.get<HTMLElement>('[tabindex="0"]').element.focus()
    expect(await press('ArrowRight')).toBe('Kandang A, W2')
    expect(await press('ArrowDown')).toBe('Kandang B, W2')
    expect(await press('ArrowDown')).toBe('Kandang B, W2')
    expect(await press('End')).toBe('Kandang B, W3')
    expect(await press('Home')).toBe('Kandang B, W1')
    expect(await press('Home', true)).toBe('Kandang A, W1')
    expect(await press('End', true)).toBe('Kandang B, W3')
    expect(stops()).toEqual(['Kandang B, W3'])

    await w.setProps({ rows: ['Kandang A'], values: [[0.05, 0.08, 0.2]] })
    expect(stops()).toEqual(['Kandang A, W3'])
    w.unmount()
  })
})
