<script lang="ts" setup>
import { InlineCopyText } from '@/components/inline-copy-text'

defineProps<{ orderId: string }>()
</script>

<template>
  <InlineCopyText
    :value="orderId"
    :labels="{ copyAction: `Salin nomor pesanan ${orderId}`, copied: 'Nomor pesanan tersalin' }"
  />
</template>
