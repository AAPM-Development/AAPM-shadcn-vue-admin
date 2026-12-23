<script setup lang="ts">
import { BanknoteIcon, ClockAlertIcon, PlusIcon, ReceiptTextIcon } from '@lucide/vue'

import type { DataTableLayout, DataTableToolbarFilter } from '@/components/data-table'

import StatTile from '@/components/aapm/kit/StatTile.vue'
import { DataTable, DataTableToolbar } from '@/components/data-table'
import { BasicPage } from '@/components/global-layout'
import { Button } from '@/components/ui/button'
import { formatRupiah } from '@/lib/format-id'

import type { FeedInvoice } from './data/feed-invoices'

import { columns } from './components/columns'
import { feedInvoices, STATUSES } from './data/feed-invoices'

const left = (rows: FeedInvoice[]) => rows.reduce((sum, row) => sum + row.amount - row.paid, 0)
const overdue = feedInvoices.filter(row => row.status === 'overdue')

const filters = [{ column: 'status', title: 'Status', options: STATUSES }] satisfies DataTableToolbarFilter[]
const layout: DataTableLayout = {
  label: 'Tabel faktur pakan',
  secondary: ['due'],
  end: ['amount', 'paid'],
  card: { number: 'title', status: 'badge' },
  labels: { supplier: 'Pemasok', date: 'Tanggal', due: 'Jatuh tempo', amount: 'Nilai', paid: 'Dibayar' },
}
</script>

<template>
  <BasicPage title="Faktur pakan">
    <div class="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-4">
        <StatTile label="Total faktur" :value="formatRupiah(feedInvoices.reduce((sum, row) => sum + row.amount, 0))" :note="`${feedInvoices.length} faktur`" :icon="ReceiptTextIcon" />
        <StatTile label="Belum dibayar" :value="formatRupiah(left(feedInvoices))" :icon="BanknoteIcon" tone="amber" />
        <StatTile label="Lewat tempo" :value="formatRupiah(left(overdue))" :note="`${overdue.length} faktur`" :icon="ClockAlertIcon" tone="red" />
      </div>
      <DataTable :data="feedInvoices" :columns="columns" :layout="layout">
        <template #toolbar="{ table }">
          <DataTableToolbar title="Daftar faktur" :table="table" :filters="filters" search-column="number" search-placeholder="Cari nomor faktur">
            <template #actions>
              <Button size="sm" as-child>
                <RouterLink to="/purchases/feed-invoices/add">
                  <PlusIcon />Tambah
                </RouterLink>
              </Button>
            </template>
          </DataTableToolbar>
        </template>
      </DataTable>
    </div>
  </BasicPage>
</template>

<route lang="yaml">
meta:
  title: 'Faktur pakan'
  icon: 'billing'
  permission: 'purchases.view'
</route>
