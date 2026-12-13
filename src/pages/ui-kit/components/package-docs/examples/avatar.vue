<script setup lang="ts">
import { Avatar, AvatarFallback, AvatarImage, Button } from '@aapm/ui-vue'
import { ref } from 'vue'

// Contoh mandiri; di aplikasi, ganti dengan URL foto dari profil pengguna.
const illustration = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="lightgray"/><circle cx="32" cy="24" r="12" fill="dimgray"/><path d="M10 64a22 22 0 0 1 44 0" fill="dimgray"/></svg>'
const photo = `data:image/svg+xml,${encodeURIComponent(illustration)}`
const showPhoto = ref(true)
const imageStatus = ref('idle')
</script>

<template>
  <div class="example">
    <div class="identity">
      <Avatar aria-hidden="true">
        <AvatarImage :src="showPhoto ? photo : ''" alt="" width="64" height="64" @loading-status-change="imageStatus = $event" />
        <AvatarFallback>RN</AvatarFallback>
      </Avatar>
      <div>
        <strong>Rina Nugraha</strong>
        <p role="status">
          {{ imageStatus === 'loaded' ? 'Foto tersedia' : 'Inisial tersedia' }}
        </p>
      </div>
    </div>
    <Button type="button" variant="outline" @click="showPhoto = !showPhoto">
      {{ showPhoto ? 'Tampilkan inisial' : 'Tampilkan foto' }}
    </Button>
  </div>
</template>

<style scoped>
.example {
  display: grid;
  justify-items: start;
  gap: 1rem;
}
.identity {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
</style>
