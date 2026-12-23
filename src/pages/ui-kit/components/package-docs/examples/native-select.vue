<script setup lang="ts">
import { Label, NativeSelect, NativeSelectOption } from '@aapm/ui-vue'
import { ref, useId } from 'vue'

const id = useId()
const unit = ref('kg')
</script>

<template>
  <div class="example">
    <Label :for="id">Satuan</Label>
    <NativeSelect :id="id" v-model="unit">
      <NativeSelectOption value="kg">
        Kilogram
      </NativeSelectOption>
      <NativeSelectOption value="zak">
        Zak
      </NativeSelectOption>
      <NativeSelectOption value="ton">
        Ton
      </NativeSelectOption>
    </NativeSelect>
    <p role="status">
      Dipilih: {{ unit }}
    </p>
  </div>
</template>

<style scoped>
.example {
  display: grid;
  gap: 0.625rem;
}
</style>
