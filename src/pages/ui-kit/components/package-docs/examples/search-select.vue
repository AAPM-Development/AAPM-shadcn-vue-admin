<script setup lang="ts">
import type { SearchOption } from '@aapm/ui-vue'

import { Label, SearchSelect } from '@aapm/ui-vue'
import { ref, useId } from 'vue'

const id = useId()
const supplier = ref<string | null>(null)
const suppliers: SearchOption[] = [
  { value: 'nusantara', label: 'PT Pakan Nusantara', note: 'Padang' },
  { value: 'jagung', label: 'CV Jagung Limapuluh Kota', note: 'Payakumbuh' },
  { value: 'protein', label: 'PT Sumber Protein Asia', note: 'Medan' },
]
</script>

<template>
  <div class="example">
    <Label :for="id">Pemasok</Label>
    <SearchSelect :id="id" v-model="supplier" :options="suppliers" placeholder="Cari pemasok" />
    <p role="status">
      {{ supplier ? `Dipilih: ${supplier}` : 'Belum dipilih' }}
    </p>
  </div>
</template>

<style scoped>
.example {
  display: grid;
  gap: 0.625rem;
  width: min(100%, 24rem);
}
</style>
