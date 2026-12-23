<script setup lang="ts">
import { Button, formatRupiah, Input, ListCard, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@aapm/ui-vue'
import { computed, ref } from 'vue'

const query = ref('')
const invoices = [
  { number: 'FP-0048', supplier: 'PT Pakan Nusantara', amount: 184_500_000 },
  { number: 'FP-0047', supplier: 'CV Jagung Limapuluh Kota', amount: 1_250_000_000 },
  { number: 'FP-0046', supplier: 'PT Sumber Protein Asia', amount: 96_412_350.5 },
]
const shown = computed(() => invoices.filter(row => `${row.number} ${row.supplier}`.toLowerCase().includes(query.value.toLowerCase())))
</script>

<template>
  <ListCard title="Daftar faktur" :level="3" class="example">
    <template #tools>
      <Input v-model="query" type="search" aria-label="Cari faktur" placeholder="Cari faktur" class="search" />
    </template>
    <template #actions>
      <Button type="button" size="sm">
        Tambah
      </Button>
    </template>
    <div class="frame" role="region" aria-label="Tabel faktur" tabindex="0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nomor</TableHead>
            <TableHead>Pemasok</TableHead>
            <TableHead class="amount">
              Nilai
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="row in shown" :key="row.number">
            <TableCell>{{ row.number }}</TableCell>
            <TableCell>{{ row.supplier }}</TableCell>
            <TableCell class="amount">
              {{ formatRupiah(row.amount) }}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
    <template #footer>
      <p role="status">
        {{ shown.length }} dari {{ invoices.length }} faktur
      </p>
    </template>
  </ListCard>
</template>

<style scoped>
.example {
  width: 100%;
}
.search {
  width: min(100%, 14rem);
}
.frame {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: 0.5rem;
}
.amount {
  text-align: end;
  font-variant-numeric: tabular-nums;
}
</style>
