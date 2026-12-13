<script setup lang="ts">
import { Button } from '@aapm/ui-vue'
import { ref } from 'vue'

const count = ref(0)
</script>

<template>
  <div class="example">
    <div class="actions">
      <Button type="button" @click="count++">
        Tambah
      </Button>
      <Button type="button" variant="outline" :disabled="count === 0" @click="count = 0">
        Atur ulang
      </Button>
    </div>
    <p role="status">
      Jumlah: {{ count }}
    </p>
  </div>
</template>

<style scoped>
.example {
  display: grid;
  gap: 0.75rem;
  text-align: center;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
}
</style>
