<script setup lang="ts">
import Error from '@/components/custom-error.vue'

import { resolveErrorPage } from './data/error-pages'

const route = useRoute('/errors/[code]')
const errorPage = computed(() => resolveErrorPage(route.params.code))
</script>

<template>
  <Error :code="errorPage.code" />
</template>

<route lang="yaml">
meta:
  layout: blank
</route>
