<script setup lang="ts">
import { BasicPage } from '@/components/global-layout'

import BillingHistory from './components/billing-history/index.vue'
import BillingPlan from './components/billing-plan/index.vue'
</script>

<template>
  <BasicPage
    title="Paket dan tagihan"
    description="Kelola paket dan riwayat tagihan Anda di sini."
  >
    <BillingPlan />
    <div class="mt-4">
      <BillingHistory />
    </div>
  </BasicPage>
</template>

<route lang="yaml">
meta:
  title: 'Paket & harga'
  icon: 'billing'
  permission: 'billing.view'
</route>
