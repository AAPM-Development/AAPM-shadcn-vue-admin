import { h } from 'vue'

import type { DataTableColumnDef } from '@/components/data-table'

import ToneChip from '@/components/aapm/tone/tone-chip.vue'
import { DataTableColumnHeader } from '@/components/data-table'
import { showDate } from '@/lib/date-field'
import { formatRupiah } from '@/lib/format-id'

import type { FeedInvoice } from '../data/feed-invoices'

import { STATUSES } from '../data/feed-invoices'

function column(key: keyof FeedInvoice, title: string, show: (row: FeedInvoice) => string): DataTableColumnDef<FeedInvoice> {
  return {
    accessorKey: key,
    header: scope => h(DataTableColumnHeader<FeedInvoice>, { column: scope.column, title }),
    cell: ({ row }) => show(row.original),
  }
}

export const columns: DataTableColumnDef<FeedInvoice>[] = [
  { ...column('number', 'Nomor', row => row.number), enableHiding: false },
  column('supplier', 'Pemasok', row => row.supplier),
  column('date', 'Tanggal', row => showDate(row.date)),
  column('due', 'Jatuh tempo', row => showDate(row.due)),
  column('amount', 'Nilai', row => formatRupiah(row.amount)),
  column('paid', 'Dibayar', row => formatRupiah(row.paid)),
  {
    ...column('status', 'Status', row => row.status),
    cell: ({ row }) => {
      const status = STATUSES.find(s => s.value === row.original.status)!
      return h(ToneChip, { tone: status.tone, dot: true }, () => status.label)
    },
    filterFn: 'arrHas',
  },
]
