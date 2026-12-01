<script setup lang="ts">
import Error from '@/components/custom-error.vue'
</script>

<template>
  <Error :code="404" />
</template>

<route lang="yaml">
meta:
  layout: false
</route>
