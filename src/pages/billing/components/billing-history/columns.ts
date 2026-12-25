import type { DataTableColumnDef } from '@/components/data-table'

import ToneChip from '@/components/aapm/tone/tone-chip.vue'
import { toneOf } from '@/components/aapm/tone/tones'
import { DataTableColumnHeader } from '@/components/data-table'
import { showDate } from '@/lib/date-field'
import { formatRupiah } from '@/lib/format-id'

import type { Billing } from './data/schema'

import CopyOrderId from '../copy-order-id.vue'
import DataTableRowActions from './data-table-row-actions.vue'
import { plans, statuses } from './data/data'

export const columns: DataTableColumnDef<Billing>[] = [

  {
    accessorKey: 'id',
    header: ({ column }) => h(DataTableColumnHeader<Billing>, { column, title: 'ID' }),
    cell: ({ row }) => h('div', { }, row.getValue('id')),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: 'amount',
    header: ({ column }) => h(DataTableColumnHeader<Billing>, { column, title: 'Nilai' }),
    cell: ({ row }) => formatRupiah(row.original.amount),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: 'date',
    header: ({ column }) => h(DataTableColumnHeader<Billing>, { column, title: 'Tanggal' }),
    cell: ({ row }) => showDate(row.original.date),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: 'plan',
    header: ({ column }) => h(DataTableColumnHeader<Billing>, { column, title: 'Paket' }),
    cell: ({ row }) => h(ToneChip, { tone: toneOf('plan', row.getValue('plan')), variant: 'outline', dot: true }, () => plans.find(plan => plan.value === row.original.plan)?.label ?? row.original.plan),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: 'status',
    header: ({ column }) => h(DataTableColumnHeader<Billing>, { column, title: 'Status' }),
    cell: ({ row }) => {
      const status = statuses.find(status => status.value === row.getValue('status'))
      if (!status)
        return h('div', { }, row.getValue('status'))

      return h(ToneChip, { tone: toneOf('billing', status.value), icon: status.icon }, () => status.label)
    },
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: 'orderId',
    header: ({ column }) => h(DataTableColumnHeader<Billing>, { column, title: 'Nomor pesanan' }),
    cell: ({ row }) => row.original.orderId ? h(CopyOrderId, { orderId: row.original.orderId }) : 'Belum ada',
    enableSorting: false,
    enableHiding: false,
  },
  {
    id: 'actions',
    cell: ({ row }) => h(DataTableRowActions, { row }),
  },
]
