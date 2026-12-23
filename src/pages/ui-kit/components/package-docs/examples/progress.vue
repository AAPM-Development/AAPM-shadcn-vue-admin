<script setup lang="ts">
import { Button, Progress } from '@aapm/ui-vue'
import { ref } from 'vue'

const done = ref(40)
</script>

<template>
  <div class="example">
    <Progress :model-value="done" aria-label="Unggahan foto kandang" />
    <p role="status">
      {{ done }}% terunggah
    </p>
    <Button type="button" size="sm" variant="outline" @click="done = done >= 100 ? 0 : done + 20">
      {{ done >= 100 ? 'Ulangi' : 'Lanjutkan' }}
    </Button>
  </div>
</template>

<style scoped>
.example {
  display: grid;
  justify-items: start;
  gap: 0.75rem;
  width: min(100%, 24rem);
}
</style>
