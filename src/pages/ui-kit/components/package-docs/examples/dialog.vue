<script setup lang="ts">
import { Button, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogOverlay, DialogScrollContent, DialogTitle, DialogTrigger } from '@aapm/ui-vue'
import { ref } from 'vue'

const confirmed = ref(false)
</script>

<template>
  <div class="example">
    <div class="actions">
      <Dialog>
        <DialogTrigger as-child>
          <Button type="button">
            Buka dialog
          </Button>
        </DialogTrigger>
        <DialogContent :show-close-button="false">
          <template #overlay>
            <DialogOverlay class="overlay" />
          </template>
          <DialogHeader>
            <DialogTitle>Konfirmasi laporan</DialogTitle>
            <DialogDescription>Tandai laporan sebagai siap ditinjau.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose as-child>
              <Button type="button" variant="outline">
                Batal
              </Button>
            </DialogClose>
            <DialogClose as-child>
              <Button type="button" @click="confirmed = true">
                Konfirmasi
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog>
        <DialogTrigger as-child>
          <Button type="button" variant="outline">
            Contoh isi panjang
          </Button>
        </DialogTrigger>
        <DialogScrollContent>
          <DialogHeader>
            <DialogTitle>Riwayat stok</DialogTitle>
            <DialogDescription>Gulir untuk membaca catatan lengkap.</DialogDescription>
          </DialogHeader>
          <ol class="records">
            <li v-for="entry in 18" :key="entry">
              Pencatatan stok {{ entry }}
            </li>
          </ol>
          <DialogFooter>
            <DialogClose as-child>
              <Button type="button" variant="outline">
                Tutup
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogScrollContent>
      </Dialog>
    </div>
    <p role="status">
      {{ confirmed ? 'Laporan siap ditinjau.' : 'Menunggu konfirmasi.' }}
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
.overlay[data-slot='dialog-overlay'] {
  background-color: color-mix(in oklab, var(--foreground) 32%, transparent);
}
.records {
  display: grid;
  gap: 0.625rem;
  margin: 0;
  padding-inline-start: 1.5rem;
  list-style: decimal;
}
</style>
