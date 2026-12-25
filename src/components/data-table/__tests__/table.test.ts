// @vitest-environment happy-dom

import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { computed, effectScope, nextTick, shallowRef } from 'vue'

import { DEFAULT_PAGE_SIZE } from '@/constants/app'

import type { DataTableColumnDef } from '../table'

import DataTable from '../data-table.vue'
import { clampServerPageIndex, useDataTable } from '../table'

interface Person {
  id: number
  name: string
  status: 'active' | 'inactive'
}

const data: Person[] = [
  { id: 1, name: 'Ada', status: 'active' },
  { id: 2, name: 'Grace', status: 'inactive' },
  { id: 3, name: 'Linus', status: 'active' },
]

const columns: DataTableColumnDef<Person>[] = [
  { accessorKey: 'name' },
  { accessorKey: 'status', filterFn: 'arrHas' },
]

describe('useDataTable', () => {
  it('renders a finite page count for client-side pagination', async () => {
    const wrapper = mount(DataTable<Person>, {
      props: { columns, data },
    })

    expect(wrapper.text()).toContain('Halaman 1 dari 1')
    expect(wrapper.text()).not.toContain('NaN')

    wrapper.unmount()
  })

  it('uses the shared default page size', () => {
    const scope = effectScope()
    const table = scope.run(() => useDataTable<Person>({ columns, data }))!

    expect(table.atoms.pagination.get().pageSize).toBe(DEFAULT_PAGE_SIZE)

    scope.stop()
  })

  it('owns filtering and pagination state', () => {
    const scope = effectScope()
    const table = scope.run(() => useDataTable<Person>({ columns, data }))!

    table.getColumn('status')?.setFilterValue(['active'])
    expect(table.getFilteredRowModel().rows).toHaveLength(2)

    table.setPageSize(1)
    table.nextPage()
    expect(table.atoms.pagination.get()).toEqual({ pageIndex: 1, pageSize: 1 })
    expect(table.getRowModel().rows[0]?.original.name).toBe('Linus')

    scope.stop()
  })

  it('uses controlled pagination for server-provided rows', async () => {
    const scope = effectScope()
    const pagination = shallowRef({ pageIndex: 0, pageSize: 2 })
    const rowCount = shallowRef(5)
    const table = scope.run(() => useDataTable<Person>({
      columns,
      data,
      manualPagination: true,
      rowCount,
      state: computed(() => ({ pagination: pagination.value })),
      onPaginationChange: (next) => {
        pagination.value = typeof next === 'function' ? next(pagination.value) : next
      },
    }))!

    expect(table.getRowModel().rows).toHaveLength(3)
    expect(table.getPageCount()).toBe(3)

    table.nextPage()
    expect(pagination.value).toEqual({ pageIndex: 1, pageSize: 2 })

    rowCount.value = 9
    await nextTick()
    expect(table.getPageCount()).toBe(5)

    scope.stop()
  })

  it('counts server pages from rowCount, not from the rows of this page', async () => {
    const onChange = vi.fn()
    const wrapper = mount(DataTable<Person>, {
      props: { columns, data: data.slice(0, 2), serverPagination: { state: { pageIndex: 0, pageSize: 2 }, rowCount: 9, onChange } },
    })

    expect(wrapper.text()).toContain('Halaman 1 dari 5')
    // the heading and both rows: the page is not sliced again
    expect(wrapper.findAll('[data-slot="table-row"]')).toHaveLength(3)

    await wrapper.findAll('button').find(button => button.text() === 'Ke halaman berikutnya')!.trigger('click')
    expect(onChange).toHaveBeenCalledOnce()

    wrapper.unmount()
  })

  it('never changes the server page itself while the total is still the old one', async () => {
    const onChange = vi.fn()
    const wrapper = mount(DataTable<Person>, {
      props: { columns, data, serverPagination: { state: { pageIndex: 0, pageSize: 10 }, rowCount: 12, onChange } },
    })

    await wrapper.setProps({ serverPagination: { state: { pageIndex: 4, pageSize: 20 }, rowCount: 12, onChange } })
    await nextTick()
    expect(onChange).not.toHaveBeenCalled()

    wrapper.unmount()
  })
})

describe('clampServerPageIndex', () => {
  it('moves to the last page when the confirmed total no longer has this one', () => {
    expect(clampServerPageIndex({ pageIndex: 4, pageSize: 10 }, 12)).toEqual({ pageIndex: 1, pageSize: 10 })
    expect(clampServerPageIndex({ pageIndex: 2, pageSize: 10 }, 20)).toEqual({ pageIndex: 1, pageSize: 10 })
  })

  it('returns the same state when the page exists or there are no rows', () => {
    const state = { pageIndex: 1, pageSize: 10 }
    expect(clampServerPageIndex(state, 25)).toBe(state)
    expect(clampServerPageIndex(state, 0)).toBe(state)
  })
})

describe('data table layout', () => {
  const layout = {
    label: 'Tabel orang',
    secondary: ['status'],
    card: { name: 'title', status: 'badge' },
    labels: { status: 'Status' },
  } as const

  it('wraps the table in a labelled region, so a keyboard user can reach columns that scroll', () => {
    const wrapper = mount(DataTable<Person>, { props: { columns, data, layout } })
    const region = wrapper.find('[data-aapm-table-region]')
    expect(region.attributes('role')).toBe('region')
    expect(region.attributes('aria-label')).toBe('Tabel orang')
    wrapper.unmount()
  })

  it('hides secondary columns when the table region is narrow, with a container query', () => {
    const wrapper = mount(DataTable<Person>, { props: { columns, data, layout } })
    const statusCells = wrapper.findAll('th, td').filter(c => c.classes().includes('@max-4xl:hidden'))
    // the header cell and one cell per row
    expect(statusCells).toHaveLength(1 + data.length)
    wrapper.unmount()
  })

  it('renders rows as cards in the card view: title, badges, then labelled fields', () => {
    const wrapper = mount(DataTable<Person>, {
      props: { columns: [...columns, { accessorKey: 'id' }], data, layout: { ...layout, view: 'cards', labels: { id: 'Nomor' } } },
    })
    expect(wrapper.find('table').exists()).toBe(false)
    const cards = wrapper.findAll('[data-slot="data-card"]')
    expect(cards).toHaveLength(data.length)
    expect(cards[0].find('[data-slot="data-card-title"]').text()).toBe('Ada')
    expect(cards[0].find('[data-slot="data-card-badges"]').text()).toBe('active')
    expect(cards[0].find('dt').text()).toBe('Nomor')
    expect(cards[0].find('dd').text()).toBe('1')
    wrapper.unmount()
  })

  it('stays a table before it has been measured (no flash of cards)', () => {
    const wrapper = mount(DataTable<Person>, { props: { columns, data, layout } })
    expect(wrapper.find('table').exists()).toBe(true)
    wrapper.unmount()
  })

  it('says there are no results in Indonesian', () => {
    const wrapper = mount(DataTable<Person>, { props: { columns, data: [] } })
    expect(wrapper.text()).toContain('Tidak ada hasil')
    expect(wrapper.text()).not.toContain('No result')
    wrapper.unmount()
  })
})
