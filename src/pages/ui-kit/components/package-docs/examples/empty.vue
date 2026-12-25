<script setup lang="ts">
import { Button, Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle, ErpIllustration } from '@aapm/ui-vue'
import { ref } from 'vue'

const cleared = ref(false)
</script>

<template>
  <Empty>
    <EmptyHeader>
      <EmptyMedia>
        <ErpIllustration :name="cleared ? 'kosong' : 'pilih'" />
      </EmptyMedia>
      <EmptyTitle>{{ cleared ? 'Belum ada faktur' : 'Tidak ada yang cocok' }}</EmptyTitle>
      <EmptyDescription>{{ cleared ? 'Faktur baru akan tampil di sini.' : 'Tidak ada faktur untuk bulan ini.' }}</EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Button type="button" variant="outline" @click="cleared = !cleared">
        {{ cleared ? 'Saring lagi' : 'Hapus saringan' }}
      </Button>
    </EmptyContent>
  </Empty>
</template>
