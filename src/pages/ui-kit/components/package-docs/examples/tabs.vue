<script setup lang="ts">
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@aapm/ui-vue'
import { ref } from 'vue'

const selected = ref<string | number>('ringkasan')
</script>

<template>
  <Tabs v-model="selected" activation-mode="manual" class="example">
    <TabsList aria-label="Informasi pemasok">
      <TabsTrigger value="ringkasan">
        Ringkasan
      </TabsTrigger>
      <TabsTrigger value="riwayat">
        Riwayat
      </TabsTrigger>
    </TabsList>
    <TabsContent value="ringkasan">
      <p>3 pesanan aktif. Pengiriman berikutnya hari Jumat.</p>
    </TabsContent>
    <TabsContent value="riwayat">
      <p>2 pengiriman selesai dalam 30 hari terakhir.</p>
    </TabsContent>
  </Tabs>
</template>

<style scoped>
.example {
  gap: 0.75rem;
  width: min(100%, 26rem);
}
</style>
