// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'

import BulkActions from '../bulk-actions.vue'
import { useDataTable } from '../table'

const rows = [{ name: 'Ada' }, { name: 'Grace' }]

function mountBar() {
  let table!: ReturnType<typeof useDataTable<{ name: string }>>
  const wrapper = mount(defineComponent({
    setup() {
      table = useDataTable({ columns: [{ accessorKey: 'name' }], data: rows })
      return () => h(BulkActions<{ name: string }>, { table, entityName: 'tugas' })
    },
  }))
  return { wrapper, selected: () => table.getSelectedRowModel().rows.length, select: () => table.toggleAllRowsSelected(true) }
}

function pressEscape() {
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
}

describe('bulk actions', () => {
  it('renders nothing over the page until a row is selected', async () => {
    const { wrapper, select } = mountBar()
    expect(wrapper.find('div').exists()).toBe(false)

    select()
    await nextTick()
    expect(wrapper.text()).toContain('2')
    expect(wrapper.text()).toContain('tugas dipilih')
    wrapper.unmount()
  })

  it('clears the selection on Escape', async () => {
    const { wrapper, select, selected } = mountBar()
    select()
    await nextTick()

    pressEscape()
    expect(selected()).toBe(0)
    wrapper.unmount()
  })

  it('leaves Escape to an open dialog or menu', async () => {
    const { wrapper, select, selected } = mountBar()
    select()
    await nextTick()

    const dialog = document.createElement('div')
    dialog.setAttribute('role', 'alertdialog')
    dialog.dataset.state = 'open'
    document.body.append(dialog)
    pressEscape()
    expect(selected()).toBe(2)

    dialog.remove()
    pressEscape()
    expect(selected()).toBe(0)
    wrapper.unmount()
  })
})
