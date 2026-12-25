import { h } from 'vue'

import type { DataTableColumnDef } from '@/components/data-table'

import ToneChip from '@/components/aapm/tone/tone-chip.vue'
import { toneOf } from '@/components/aapm/tone/tones'
import { createSelectColumn, DataTableColumnHeader } from '@/components/data-table'

import type { Task } from '../data/schema'

import { labels, priorities, statuses } from '../data/data'
import DataTableRowActions from './data-table-row-actions.vue'

export const columns: DataTableColumnDef<Task>[] = [
  createSelectColumn<Task>(),
  {
    accessorKey: 'id',
    header: ({ column }) => h(DataTableColumnHeader<Task>, { column, title: 'Tugas' }),
    cell: ({ row }) => h('div', { class: 'w-20' }, row.getValue('id')),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: 'title',
    meta: { label: 'Judul' },
    header: ({ column }) => h(DataTableColumnHeader<Task>, { column, title: 'Judul' }),

    cell: ({ row }) => {
      const label = labels.find(label => label.value === row.original.label)

      // The chip keeps its width and wraps above the title when space runs out (card view on phones)
      return h('div', { class: 'flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1' }, [
        label ? h(ToneChip, { tone: toneOf('label', label.value), variant: 'outline', dot: true, class: 'shrink-0 whitespace-nowrap [overflow-wrap:normal]' }, () => label.label) : null,
        h('span', { class: 'max-w-[500px] truncate font-medium' }, row.getValue('title')),
      ])
    },
  },
  {
    accessorKey: 'status',
    meta: { label: 'Status' },
    header: ({ column }) => h(DataTableColumnHeader<Task>, { column, title: 'Status' }),

    cell: ({ row }) => {
      const status = statuses.find(
        status => status.value === row.getValue('status'),
      )

      if (!status)
        return null

      return h(ToneChip, { tone: toneOf('task', status.value), icon: status.icon }, () => status.label)
    },
    filterFn: 'arrHas',
  },
  {
    accessorKey: 'priority',
    meta: { label: 'Prioritas' },
    header: ({ column }) => h(DataTableColumnHeader<Task>, { column, title: 'Prioritas' }),
    cell: ({ row }) => {
      const priority = priorities.find(
        priority => priority.value === row.getValue('priority'),
      )

      if (!priority)
        return null

      return h(ToneChip, { tone: toneOf('priority', priority.value), icon: priority.icon, variant: 'outline' }, () => priority.label)
    },
    filterFn: 'arrHas',
  },
  {
    id: 'actions',
    cell: ({ row }) => h(DataTableRowActions, { row }),
  },
]
