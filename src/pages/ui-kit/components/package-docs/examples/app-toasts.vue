<script setup lang="ts">
import { AppToasts, beginWait, BusyButton, Button, notify, WaitRegion, WaitRing } from '@aapm/ui-vue'
import { reactive } from 'vue'

const busy = reactive({ save: false, stock: false })

async function work(name: keyof typeof busy, message: string) {
  busy[name] = true
  const done = beginWait()
  await new Promise(resolve => setTimeout(resolve, 1500))
  done()
  busy[name] = false
  notify.success(message)
}
</script>

<template>
  <!-- Once, in the root of the application. -->
  <AppToasts />

  <div class="example">
    <div class="actions">
      <BusyButton :busy="busy.save" @click="work('save', 'Faktur tersimpan')">
        Simpan
      </BusyButton>
      <Button type="button" variant="outline" :disabled="busy.stock" @click="work('stock', 'Stok diperbarui')">
        Perbarui stok
      </Button>
      <Button type="button" variant="outline" @click="notify.blocking('Stok tidak cukup', { description: 'Kurangi jumlah atau pilih gudang lain.' })">
        Tampilkan kesalahan
      </Button>
    </div>
    <WaitRegion :busy="busy.stock">
      <p class="stock">
        Stok jagung 38.250 kg
      </p>
    </WaitRegion>
    <p class="mark">
      <WaitRing style="width: 1.5rem" /> Penanda tunggu
    </p>
  </div>
</template>

<style scoped>
.example {
  display: grid;
  gap: 1rem;
  width: min(100%, 30rem);
}
.actions,
.mark {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.stock {
  padding: 2rem 1rem;
  border: 1px solid var(--border);
  border-radius: 0.5rem;
  text-align: center;
}
</style>
