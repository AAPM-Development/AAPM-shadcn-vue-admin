<script setup lang="ts">
import { formatRupiah, Label, NumberInput } from '@aapm/ui-vue'
import { ref, useId } from 'vue'

const id = useId()
const amount = ref<number | null>(1_000_000)
const weight = ref<number | null>(1250.5)
</script>

<template>
  <div class="example">
    <Label :for="`${id}-amount`">Nominal</Label>
    <NumberInput :id="`${id}-amount`" v-model="amount" kind="currency" />
    <Label :for="`${id}-weight`">Berat</Label>
    <NumberInput :id="`${id}-weight`" v-model="weight" suffix="kg" :digits="3" />
    <p role="status">
      Tampil {{ formatRupiah(amount ?? 0) }}, tersimpan <code>{{ amount ?? 'null' }}</code>
    </p>
  </div>
</template>

<style scoped>
.example {
  display: grid;
  gap: 0.625rem;
  width: min(100%, 22rem);
}
</style>
