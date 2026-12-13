<script setup lang="ts">
import { Input, Label } from '@aapm/ui-vue'
import { useId } from 'vue'

const id = useId()
</script>

<template>
  <div class="example">
    <Label :for="id">Klik label untuk fokus ke kolom</Label>
    <Input :id="id" name="reference" placeholder="Nomor referensi" />
  </div>
</template>

<style scoped>
.example {
  display: grid;
  gap: 0.625rem;
  width: min(100%, 24rem);
}
</style>
