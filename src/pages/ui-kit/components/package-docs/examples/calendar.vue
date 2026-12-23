<script setup lang="ts">
import { Calendar } from '@aapm/ui-vue'
import { ref } from 'vue'

const picked = ref('')
</script>

<template>
  <div class="example">
    <Calendar locale="id-ID" layout="month-and-year" @update:model-value="date => picked = date?.toString() ?? ''" />
    <p role="status">
      {{ picked ? `Dipilih ${picked}` : 'Belum ada tanggal dipilih' }}
    </p>
  </div>
</template>

<style scoped>
.example {
  display: grid;
  justify-items: center;
  gap: 0.75rem;
}
</style>
