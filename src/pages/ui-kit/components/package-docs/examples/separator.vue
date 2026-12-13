<script setup lang="ts">
import { Button, Separator } from '@aapm/ui-vue'
import { ref } from 'vue'

const stacked = ref(false)
</script>

<template>
  <div class="example">
    <div class="details" :class="{ stacked }">
      <p>Umum</p>
      <Separator :decorative="false" :orientation="stacked ? 'horizontal' : 'vertical'" class="divider" />
      <p>Preferensi</p>
    </div>
    <Button type="button" variant="outline" @click="stacked = !stacked">
      {{ stacked ? 'Susun menyamping' : 'Susun ke bawah' }}
    </Button>
  </div>
</template>

<style scoped>
.example {
  display: grid;
  justify-items: center;
  gap: 1rem;
}
.details {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
.details.stacked {
  flex-direction: column;
}
.divider[data-orientation='vertical'] {
  height: 1rem;
}
</style>
