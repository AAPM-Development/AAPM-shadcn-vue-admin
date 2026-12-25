<script setup lang="ts">
import { formatQuantity, formatRupiah, StatTile } from '@aapm/ui-vue'
</script>

<template>
  <div class="example">
    <StatTile label="Total faktur" :value="formatRupiah(12_594_727_350.49)" note="12 faktur" illustration="pembelian" />
    <StatTile label="Lewat tempo" :value="formatRupiah(21_390_000)" note="2 faktur" tone="red">
      <template #icon>
        <b>!</b>
      </template>
    </StatTile>
    <StatTile label="Stok pakan" :value="`${formatQuantity(38_250.5)} kg`" tone="amber" illustration="pakan" />
  </div>
</template>

<style scoped>
.example {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
  gap: 1rem;
  width: 100%;
}
</style>
