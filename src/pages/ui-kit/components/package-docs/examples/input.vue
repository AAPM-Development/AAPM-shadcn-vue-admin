<script setup lang="ts">
import { Input, Label } from '@aapm/ui-vue'
import { ref, useId } from 'vue'

const id = useId()
const name = ref('')
</script>

<template>
  <div class="example">
    <Label :for="id">Nama proyek</Label>
    <Input :id="id" v-model="name" :aria-describedby="`${id}-hint`" placeholder="Misalnya Audit stok" />
    <small :id="`${id}-hint`">Gunakan nama proyek yang mudah dicari.</small>
    <p>Pratinjau: {{ name || 'Nama belum diisi' }}</p>
  </div>
</template>

<style scoped>
.example {
  display: grid;
  gap: 0.625rem;
  width: min(100%, 24rem);
}
</style>
