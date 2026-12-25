<script setup lang="ts">
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle, ErpBanner, ErpIllustration } from '@aapm/ui-vue'
</script>

<template>
  <div class="example">
    <ErpBanner title="Laporan produksi" description="Farm Payakumbuh" :level="3" />
    <Empty>
      <EmptyHeader>
        <EmptyMedia>
          <ErpIllustration name="pilih" />
        </EmptyMedia>
        <EmptyTitle>Pilih periode laporan</EmptyTitle>
        <EmptyDescription>Ringkasan produksi akan tampil di sini.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  </div>
</template>

<style scoped>
.example {
  width: 100%;
}
</style>
