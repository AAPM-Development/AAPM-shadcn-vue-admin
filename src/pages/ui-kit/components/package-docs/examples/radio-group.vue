<script setup lang="ts">
import { Label, RadioGroup, RadioGroupItem } from '@aapm/ui-vue'
import { ref, useId } from 'vue'

const id = useId()
const payment = ref('tempo')
const options = [{ value: 'tunai', label: 'Tunai' }, { value: 'tempo', label: 'Tempo 30 hari' }]
</script>

<template>
  <RadioGroup v-model="payment" aria-label="Pembayaran">
    <div v-for="option in options" :key="option.value" class="option">
      <RadioGroupItem :id="`${id}-${option.value}`" :value="option.value" />
      <Label :for="`${id}-${option.value}`">{{ option.label }}</Label>
    </div>
  </RadioGroup>
</template>

<style scoped>
.option {
  display: flex;
  align-items: center;
  gap: 0.625rem;
}
</style>
