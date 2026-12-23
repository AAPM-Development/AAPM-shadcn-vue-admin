<script setup lang="ts">
import type { NavTreeGroup } from '@aapm/ui-vue'

import { AppFrame, NavTree } from '@aapm/ui-vue'
import { h } from 'vue'

const dot = () => h('span', { style: 'width: 0.6rem; height: 0.6rem; border-radius: 0.2rem; background: currentColor' })
const groups: NavTreeGroup[] = [{
  label: 'Operasional',
  items: [
    { label: 'Ringkasan', to: '#ringkasan', icon: dot },
    { label: 'Pembelian', icon: dot, children: [
      { label: 'Faktur pakan', children: [{ label: 'Daftar', to: '#faktur' }, { label: 'Tambah', to: '#faktur-tambah' }] },
      { label: 'Pembayaran', to: '#pembayaran' },
    ] },
  ],
}]
</script>

<template>
  <!-- In an application AppFrame fills the window; the box here only keeps the example in its place. -->
  <div class="window">
    <AppFrame main-id="contoh-isi" default-open>
      <template #brand="{ rail }">
        <strong>{{ rail ? 'A' : 'AAPM' }}</strong>
      </template>
      <template #menu="{ rail, panelClass }">
        <NavTree label="Contoh menu" :groups="groups" current="#faktur" :rail="rail" :panel-class="panelClass" />
      </template>
      <template #header>
        Pembelian / Faktur pakan
      </template>
      <h3>Faktur pakan</h3>
      <p>Isi halaman.</p>
    </AppFrame>
  </div>
</template>

<style scoped>
.window {
  width: 100%;
  height: 26rem;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 0.75rem;
  transform: translateZ(0);
}
</style>
