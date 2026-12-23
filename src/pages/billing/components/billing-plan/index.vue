<script setup lang="ts">
import PlanCard from './plan-card.vue'

const plans = [
  {
    title: 'Gratis',
    price: 0,
    billingCycle: 'bulan',
    description: 'Mulai dengan paket gratis dan jelajahi semua fitur.',
    features: [
      'Fitur 1',
      'Fitur 2',
      'Fitur 3',
    ],
    buttonLabel: 'Paket saat ini',
    active: true,
  },
  {
    title: 'Usaha kecil',
    price: 299_000,
    discount: 749_000,
    billingCycle: 'bulan',
    description: 'Kembangkan usaha Anda dengan paket usaha kecil kami.',
    features: [
      'Semua fitur paket gratis',
      '10 pengguna',
      'Penyimpanan 10 GB',
    ],
    buttonLabel: 'Pilih paket ini',
  },
  {
    title: 'Enterprise',
    price: 2_990_000,
    discount: 7_490_000,
    billingCycle: 'bulan',
    description: 'Semua kebutuhan usaha dalam satu paket enterprise.',
    features: [
      'Semua fitur paket usaha kecil',
      'Pengguna tanpa batas',
      'Penyimpanan tanpa batas',
    ],
    buttonLabel: 'Pilih paket ini',
  },
]
</script>

<template>
  <div class="p-2 rounded-md bg-secondary">
    <div class="grid grid-cols-1 gap-2 md:grid-cols-1 lg:grid-cols-3">
      <PlanCard
        v-for="(plan, index) in plans"
        :key="index"
        :title="plan.title"
        :price="plan.price"
        :discount="plan.discount"
        :billing-cycle="plan.billingCycle"
        :description="plan.description"
        :features="plan.features"
        :button-label="plan.buttonLabel"
        :active="plan.active"
      />
    </div>
  </div>
</template>
