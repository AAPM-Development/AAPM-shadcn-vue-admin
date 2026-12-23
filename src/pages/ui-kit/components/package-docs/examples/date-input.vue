<script setup lang="ts">
import { DateInput, DateRangeInput, Label } from '@aapm/ui-vue'
import { ref, useId } from 'vue'

const id = useId()
const date = ref<string | null>('2026-12-23')
const start = ref<string | null>('2026-12-01')
const end = ref<string | null>('2026-12-31')
</script>

<template>
  <div class="example">
    <Label :for="id">Tanggal faktur</Label>
    <DateInput :id="id" v-model="date" />
    <DateRangeInput v-model:start="start" v-model:end="end" label="Periode laporan" />
    <p role="status">
      Tersimpan <code>{{ date ?? 'null' }}</code>, periode <code>{{ start ?? 'null' }}</code> sampai <code>{{ end ?? 'null' }}</code>
    </p>
  </div>
</template>

<style scoped>
.example {
  display: grid;
  gap: 0.625rem;
  width: min(100%, 26rem);
}
</style>
