<script setup lang="ts">
import { Alert, AlertDescription, AlertTitle, Button } from '@aapm/ui-vue'
import { ref } from 'vue'

const failed = ref(false)
</script>

<template>
  <div class="example">
    <Button type="button" variant="outline" @click="failed = !failed">
      {{ failed ? 'Pulihkan koneksi' : 'Simulasikan gangguan' }}
    </Button>
    <Alert :variant="failed ? 'destructive' : 'default'">
      <AlertTitle>{{ failed ? 'Koneksi terputus' : 'Koneksi tersedia' }}</AlertTitle>
      <AlertDescription>
        {{ failed ? 'Periksa jaringan sebelum menyimpan.' : 'Data dapat disinkronkan.' }}
      </AlertDescription>
    </Alert>
  </div>
</template>

<style scoped>
.example {
  display: grid;
  justify-items: start;
  gap: 0.75rem;
  width: min(100%, 26rem);
}
</style>
