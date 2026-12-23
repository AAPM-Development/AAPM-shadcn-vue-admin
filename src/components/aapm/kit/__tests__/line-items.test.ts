// @vitest-environment happy-dom

import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, shallowRef } from 'vue'

import type { LineColumn } from '../LineItems.vue'

const width = shallowRef(0)
vi.mock('@vueuse/core', async original => ({ ...await original<typeof import('@vueuse/core')>(), useElementSize: () => ({ width, height: shallowRef(0) }) }))

const { default: LineItems } = await import('../LineItems.vue')

const columns: LineColumn[] = [{ key: 'item', label: 'Barang' }, { key: 'amount', label: 'Nilai', kind: 'amount' }]

function mountLines(props: Record<string, unknown> = {}) {
  const rows = shallowRef([{ id: 1 }, { id: 2 }])
  return mount(defineComponent({
    setup: () => () => h(LineItems as any, {
      label: 'Rincian',
      columns,
      rows: rows.value,
      rowKey: (row: { id: number }) => row.id,
      totals: [{ label: 'Total', value: 'Rp 1.000.000,00' }],
      onAdd: () => (rows.value = [...rows.value, { id: rows.value.length + 1 }]),
      onRemove: (row: { id: number }) => (rows.value = rows.value.filter(other => other !== row)),
      ...props,
    }, {
      'cell-item': ({ field }: any) => h('input', field),
      'cell-amount': ({ field }: any) => h('input', field),
    }),
  }), { attachTo: document.body })
}

afterEach(() => {
  document.body.innerHTML = ''
  width.value = 0
})

describe('lineItems', () => {
  it('names every field by its column and line', () => {
    const w = mountLines()
    expect(w.findAll('input').map(i => i.attributes('aria-label'))).toEqual(['Barang, baris 1', 'Nilai, baris 1', 'Barang, baris 2', 'Nilai, baris 2'])
    w.unmount()
  })

  it('goes to the new line, and to the neighbour of a deleted one', async () => {
    const w = mountLines()
    await w.get('[data-add]').trigger('click')
    await nextTick()
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Barang, baris 3')

    await w.findAll('[data-remove]')[2]!.trigger('click')
    await nextTick()
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Hapus baris 2')
    w.unmount()
  })

  it('keeps the last line', async () => {
    const w = mountLines()
    await w.findAll('[data-remove]')[0]!.trigger('click')
    await nextTick()
    expect(w.findAll('[data-remove]')).toHaveLength(0)
    expect(document.activeElement).toBe(w.get('[data-add]').element)
    w.unmount()
  })

  it('folds by its own width and never drops a column', async () => {
    const w = mountLines()
    const shape = () => w.get('[data-slot="line-items"]').attributes('data-shape')
    for (const [room, expected] of [[1200, 'table'], [480, 'table'], [470, 'list'], [280, 'stack']] as const) {
      width.value = room
      await nextTick()
      expect(shape(), `${room}px`).toBe(expected)
      expect(w.findAll('input')).toHaveLength(4)
    }
    w.unmount()
  })

  it('writes an error under its own field', () => {
    const w = mountLines({ errors: { 2: { amount: 'Isi nilai.' } } })
    const field = w.findAll('input')[3]!
    expect(field.attributes('aria-invalid')).toBe('true')
    expect(document.getElementById(field.attributes('aria-describedby')!)?.textContent).toContain('Isi nilai.')
    expect(w.findAll('[aria-invalid]')).toHaveLength(1)
    w.unmount()
  })
})
