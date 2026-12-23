<script setup lang="ts">
import type { LineColumn } from '@aapm/ui-vue'

import { formatRupiah, Input, LineItems, NumberInput } from '@aapm/ui-vue'
import { computed, ref } from 'vue'

interface Line { id: number, item: string, quantity: number | null, price: number | null }

const columns: LineColumn[] = [
  { key: 'item', label: 'Barang' },
  { key: 'quantity', label: 'Jumlah', kind: 'quantity' },
  { key: 'price', label: 'Harga', kind: 'amount' },
]
const lines = ref<Line[]>([
  { id: 1, item: 'Jagung giling', quantity: 1250.5, price: 8640 },
  { id: 2, item: 'Bekatul halus', quantity: 800, price: 4200 },
])
const total = computed(() => lines.value.reduce((sum, line) => sum + (line.quantity ?? 0) * (line.price ?? 0), 0))

let last = 2
function add() {
  lines.value.push({ id: ++last, item: '', quantity: null, price: null })
}
</script>

<template>
  <LineItems
    class="example"
    label="Rincian pembelian"
    :columns="columns"
    :rows="lines"
    :row-key="line => line.id"
    :totals="[{ label: 'Total', value: formatRupiah(total) }]"
    @add="add"
    @remove="(_, index) => lines.splice(index, 1)"
  >
    <template #cell-item="{ row, field }">
      <Input v-bind="field" v-model="row.item" autocomplete="off" />
    </template>
    <template #cell-quantity="{ row, field }">
      <NumberInput v-bind="field" v-model="row.quantity" />
    </template>
    <template #cell-price="{ row, field }">
      <NumberInput v-bind="field" v-model="row.price" kind="currency" prefix="" />
    </template>
  </LineItems>
</template>

<style scoped>
.example {
  width: 100%;
}
</style>
