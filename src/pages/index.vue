<script setup lang="ts">
import { useRouter } from 'vue-router'

import Loading from '@/components/loading.vue'

const router = useRouter()
router.push({ name: '/dashboard/' })
</script>

<template>
  <div class="flex items-center justify-center w-full h-dvh">
    <Loading />
  </div>
</template>

<route lang="yaml">
meta:
  layout: false
</route>
