<script setup lang="ts">
import { Button, Skeleton } from '@aapm/ui-vue'
import { ref } from 'vue'

const loading = ref(true)
</script>

<template>
  <div class="example" :aria-busy="loading">
    <template v-if="loading">
      <Skeleton class="title" />
      <Skeleton class="line" />
    </template>
    <template v-else>
      <strong class="title">Stok jagung</strong>
      <span class="line">38.250 kg di Gudang pakan</span>
    </template>
    <Button type="button" size="sm" variant="outline" @click="loading = !loading">
      {{ loading ? 'Tampilkan isi' : 'Muat ulang' }}
    </Button>
  </div>
</template>

<style scoped>
.example {
  display: grid;
  justify-items: start;
  gap: 0.75rem;
  width: min(100%, 20rem);
}
.title {
  width: 9rem;
  height: 1.5rem;
}
.line {
  width: 100%;
  height: 1.25rem;
}
</style>
