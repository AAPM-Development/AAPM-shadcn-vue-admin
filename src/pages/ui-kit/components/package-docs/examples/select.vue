<script setup lang="ts">
import { Label, Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@aapm/ui-vue'
import { ref, useId } from 'vue'

const id = useId()
const warehouse = ref('pakan')
</script>

<template>
  <div class="example">
    <Label :for="id">Gudang</Label>
    <Select v-model="warehouse">
      <SelectTrigger :id="id" class="field">
        <SelectValue placeholder="Pilih gudang" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectLabel>Payakumbuh</SelectLabel>
          <SelectItem value="pakan">
            Gudang pakan
          </SelectItem>
          <SelectItem value="telur">
            Gudang telur
          </SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  </div>
</template>

<style scoped>
.example {
  display: grid;
  gap: 0.625rem;
  width: min(100%, 18rem);
}
.field {
  width: 100%;
}
</style>
