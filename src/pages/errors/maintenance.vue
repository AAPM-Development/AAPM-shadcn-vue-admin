<script setup lang="ts">
import { MAINTENANCE } from '@/components/aapm/status-page/pages'
import StatusPage from '@/components/aapm/status-page/StatusPage.vue'
</script>

<template>
  <StatusPage
    mark="logo"
    mark-label="AAPM"
    :eyebrow="MAINTENANCE.eyebrow"
    :heading="MAINTENANCE.heading"
    :actions="MAINTENANCE.actions"
  />
</template>

<route lang="yaml">
meta:
  title: 'Sedang dirawat'
  layout: blank
</route>
