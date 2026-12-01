<script setup lang="ts">
import PlanCard from './plan-card.vue'

const plans = [
  {
    title: 'Gratis',
    price: 0,
    billingCycle: 'month',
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
    price: 19.99,
    discount: 49.99,
    billingCycle: 'month',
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
    price: 199.99,
    discount: 499.99,
    billingCycle: 'month',
    description: 'Semua kebutuhan usaha dalam satu paket enterprise.',
    features: [
      'Semua fitur paket usaha kecil',
      'Unlimited users',
      'Unlimited storage',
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
