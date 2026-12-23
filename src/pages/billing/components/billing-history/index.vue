<script setup lang="ts">
import type { DataTableLayout } from '@/components/data-table'

import { DataTable } from '@/components/data-table'

import type { Billing } from './data/schema'

import { columns } from './columns'
import billings from './data/billings.json' with { type: 'json' }

const layout: DataTableLayout = {
  label: 'Tabel riwayat tagihan',
  end: ['amount'],
  labels: { amount: 'Nilai', date: 'Tanggal', plan: 'Paket', status: 'Status', orderId: 'Nomor pesanan' },
}
</script>

<template>
  <DataTable :data="billings as unknown as Billing[]" :columns :layout>
    <template #toolbar>
      <h2 class="font-display text-base leading-6 font-semibold tracking-title">
        Riwayat tagihan
      </h2>
    </template>
  </DataTable>
</template>
