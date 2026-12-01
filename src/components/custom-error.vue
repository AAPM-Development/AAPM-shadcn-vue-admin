<script setup lang="ts">
import StatusPage from '@/components/aapm/status-page/StatusPage.vue'
import { resolveErrorPage } from '@/pages/errors/data/error-pages'

/**
 * Error page: the AAPM status page shared with ERP V2 (egg numerals, the requested path, the Jakarta
 * clock). The copy table lives in components/aapm/status-page/pages.ts.
 */
const props = defineProps<{ code: number }>()

const page = computed(() => resolveErrorPage(String(props.code)))
</script>

<template>
  <StatusPage
    mark="code"
    :code="page.code"
    :mark-label="`Error ${page.code} ${page.copy.name}`"
    :eyebrow="`Error ${page.code} · ${page.copy.name}`"
    :heading="page.copy.heading"
    :actions="page.copy.actions"
    show-path
  />
</template>
