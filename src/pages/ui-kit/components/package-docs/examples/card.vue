<script setup lang="ts">
import { Button, Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@aapm/ui-vue'
import { ref } from 'vue'

const saved = ref(false)
</script>

<template>
  <Card class="example">
    <CardHeader>
      <CardTitle>Rekap stok</CardTitle>
      <CardDescription>Gudang pakan</CardDescription>
      <CardAction>
        <Button type="button" size="sm" variant="outline" @click="saved = !saved">
          {{ saved ? 'Hapus dari daftar' : 'Simpan' }}
        </Button>
      </CardAction>
    </CardHeader>
    <CardContent>4 jenis bahan aktif</CardContent>
    <CardFooter>
      <p role="status">
        {{ saved ? 'Disimpan ke daftar.' : 'Belum disimpan.' }}
      </p>
    </CardFooter>
  </Card>
</template>

<style scoped>
.example {
  width: min(100%, 26rem);
}
</style>
