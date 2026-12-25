// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { effectScope, nextTick } from 'vue'

import { useDataTable } from '../table'
import DataTableViewOptions from '../view-options.vue'

describe('column menu', () => {
  it('names a column by its meta label, or by its id without one', async () => {
    const scope = effectScope()
    const table = scope.run(() => useDataTable<{ name: string, status: string }>({
      columns: [{ accessorKey: 'name', meta: { label: 'Nama' } }, { accessorKey: 'status' }],
      data: [],
    }))!
    const wrapper = mount(DataTableViewOptions<{ name: string, status: string }>, { props: { table }, attachTo: document.body })

    await wrapper.find('button').trigger('keydown', { key: 'Enter' })
    await nextTick()
    const items = Array.from(document.body.querySelectorAll('[role="menuitemcheckbox"]'))
    expect(items.map(item => item.textContent?.trim())).toEqual(['Nama', 'status'])

    wrapper.unmount()
    scope.stop()
  })
})
