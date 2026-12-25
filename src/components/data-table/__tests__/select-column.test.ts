// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'

import { createSelectColumn } from '../table-columns'

describe('select column', () => {
  const column = createSelectColumn<{ id: string }>()
  const render = (part: unknown, context: object) => mount({ render: () => h((part as (c: object) => ReturnType<typeof h>)(context)) })

  it('names both checkboxes for screen readers', () => {
    const header = render(column.header, { table: { getIsAllPageRowsSelected: () => false, getIsSomePageRowsSelected: () => false } })
    expect(header.get('[role="checkbox"]').attributes('aria-label')).toBe('Pilih semua di halaman ini')
    const cell = render(column.cell, { row: { index: 2, getIsSelected: () => false } })
    expect(cell.get('[role="checkbox"]').attributes('aria-label')).toBe('Pilih baris 3')
  })
})
