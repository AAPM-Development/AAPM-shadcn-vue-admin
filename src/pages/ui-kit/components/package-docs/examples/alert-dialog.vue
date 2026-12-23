<script setup lang="ts">
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger, Button } from '@aapm/ui-vue'
import { ref } from 'vue'

const removed = ref(false)
</script>

<template>
  <div class="example">
    <AlertDialog>
      <AlertDialogTrigger as-child>
        <Button type="button" variant="outline" :disabled="removed">
          Hapus draf
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus draf faktur?</AlertDialogTitle>
          <AlertDialogDescription>Isian yang belum disimpan ikut hilang dan tidak bisa dikembalikan.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction @click="removed = true">
            Hapus draf
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    <p role="status">
      {{ removed ? 'Draf dihapus.' : '' }}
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
