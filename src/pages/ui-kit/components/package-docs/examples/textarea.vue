<script setup lang="ts">
import { Label, Textarea } from '@aapm/ui-vue'
import { ref, useId } from 'vue'

const id = useId()
const note = ref('')
</script>

<template>
  <div class="example">
    <Label :for="id">Catatan inspeksi</Label>
    <Textarea :id="id" v-model="note" :maxlength="160" :rows="3" placeholder="Tulis temuan yang perlu ditindaklanjuti" />
    <small>{{ note.length }} / 160 karakter</small>
  </div>
</template>

<style scoped>
.example {
  display: grid;
  gap: 0.625rem;
  width: min(100%, 24rem);
}
</style>
