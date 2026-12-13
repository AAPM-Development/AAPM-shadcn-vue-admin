<script setup lang="ts">
import { Button, Checkbox, Label } from '@aapm/ui-vue'
import { ref, useId } from 'vue'

const id = useId()
const checked = ref<boolean | 'indeterminate'>('indeterminate')
</script>

<template>
  <div class="example">
    <div class="field">
      <Checkbox :id="id" v-model="checked">
        <template #default="{ state }">
          <span aria-hidden="true">{{ state === 'indeterminate' ? '−' : '✓' }}</span>
        </template>
      </Checkbox>
      <Label :for="id">Pilih seluruh dokumen</Label>
    </div>
    <p role="status">
      {{ checked === 'indeterminate' ? 'Sebagian dipilih' : checked ? 'Semua dipilih' : 'Belum dipilih' }}
    </p>
    <Button type="button" variant="outline" size="sm" @click="checked = 'indeterminate'">
      Atur sebagian
    </Button>
  </div>
</template>

<style scoped>
.example {
  display: grid;
  justify-items: start;
  gap: 0.75rem;
}
.field {
  display: flex;
  align-items: center;
  gap: 0.625rem;
}
</style>
