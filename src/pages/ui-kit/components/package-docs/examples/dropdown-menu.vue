<script setup lang="ts">
import { Button, DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@aapm/ui-vue'
import { ref } from 'vue'

const last = ref('')
const pinned = ref(false)
</script>

<template>
  <div class="example">
    <DropdownMenu>
      <DropdownMenuTrigger as-child>
        <Button type="button" variant="outline">
          Aksi faktur
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuLabel>FP-0048</DropdownMenuLabel>
        <DropdownMenuItem @select="last = 'Lihat'">
          Lihat
        </DropdownMenuItem>
        <DropdownMenuItem @select="last = 'Ubah'">
          Ubah
        </DropdownMenuItem>
        <DropdownMenuCheckboxItem v-model="pinned">
          Sematkan
        </DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" @select="last = 'Hapus'">
          Hapus
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    <p role="status">
      {{ last ? `Dipilih: ${last}` : 'Belum ada tindakan' }}{{ pinned ? ', disematkan' : '' }}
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
