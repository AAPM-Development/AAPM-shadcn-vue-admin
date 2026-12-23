<script setup lang="ts">
import { formatRupiah, Table, TableBody, TableCaption, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@aapm/ui-vue'

const rows = [{ item: 'Jagung giling', amount: 10_804_320 }, { item: 'Bekatul halus', amount: 3_360_000 }]
</script>

<template>
  <Table class="example">
    <TableCaption>Pembelian bahan pakan</TableCaption>
    <TableHeader>
      <TableRow>
        <TableHead>Barang</TableHead>
        <TableHead class="amount">
          Nilai
        </TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      <TableRow v-for="row in rows" :key="row.item">
        <TableCell>{{ row.item }}</TableCell>
        <TableCell class="amount">
          {{ formatRupiah(row.amount) }}
        </TableCell>
      </TableRow>
    </TableBody>
    <TableFooter>
      <TableRow>
        <TableCell>Total</TableCell>
        <TableCell class="amount">
          {{ formatRupiah(rows.reduce((sum, row) => sum + row.amount, 0)) }}
        </TableCell>
      </TableRow>
    </TableFooter>
  </Table>
</template>

<style scoped>
.example {
  width: 100%;
}
.amount {
  text-align: end;
  font-variant-numeric: tabular-nums;
}
</style>
