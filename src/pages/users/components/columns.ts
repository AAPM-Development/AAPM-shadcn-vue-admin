import { h } from 'vue'

import type { DataTableColumnDef } from '@/components/data-table'

import ToneChip from '@/components/aapm/tone/tone-chip.vue'
import { toneOf } from '@/components/aapm/tone/tones'
import { createSelectColumn, DataTableColumnHeader } from '@/components/data-table'
import { InlineCopyText } from '@/components/inline-copy-text'

import type { User } from '../data/schema'

import { callTypes, userTypes } from '../data/data'
import DataTableRowActions from './data-table-row-actions.vue'

export const columns: DataTableColumnDef<User>[] = [
  createSelectColumn<User>(),
  {
    accessorKey: 'username',
    header: ({ column }) => h(DataTableColumnHeader<User>, { column, title: 'Nama pengguna' }),
    cell: ({ row }) => h('div', { }, row.getValue('username')),
    enableSorting: false,
    enableHiding: false,
    enableResizing: true,
  },

  {
    accessorKey: 'email',
    meta: { label: 'Email' },
    header: ({ column }) => h(DataTableColumnHeader<User>, { column, title: 'Email' }),
    cell: ({ row: { original: { email } } }) =>
      h(InlineCopyText, { value: email, variant: 'body', size: 'sm', labels: { copyAction: `Salin email ${email}`, copied: 'Email tersalin' } }),
    enableSorting: false,
    enableResizing: true,
  },

  {
    accessorKey: 'phoneNumber',
    meta: { label: 'Nomor telepon' },
    header: ({ column }) => h(DataTableColumnHeader<User>, { column, title: 'Nomor telepon' }),
    cell: ({ row }) => h('div', { }, row.getValue('phoneNumber')),
    enableSorting: false,
    enableResizing: true,
  },

  {
    accessorKey: 'status',
    meta: { label: 'Status' },
    header: ({ column }) => h(DataTableColumnHeader<User>, { column, title: 'Status' }),

    cell: ({ row }) => {
      const callType = callTypes.find(callType => callType.value === row.getValue('status'))

      if (!callType)
        return null

      return h(ToneChip, { tone: toneOf('user', callType.value), dot: true }, () => callType.label)
    },
    filterFn: 'arrHas',
    enableResizing: true,
  },

  {
    accessorKey: 'role',
    meta: { label: 'Peran' },
    header: ({ column }) => h(DataTableColumnHeader<User>, { column, title: 'Peran' }),
    cell: ({ row }) => {
      const priority = userTypes.find(
        priority => priority.value === row.getValue('role'),
      )

      if (!priority)
        return null

      return h(ToneChip, { tone: toneOf('role', priority.value), icon: priority.icon, variant: 'outline' }, () => priority.label)
    },
    enableSorting: false,
    enableResizing: true,
    filterFn: 'arrHas',
  },

  {
    id: 'actions',
    cell: ({ row }) => h(DataTableRowActions, { row }),
  },
]
