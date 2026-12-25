<script setup lang="ts">
import { toneOf } from '@/components/aapm/tone/tones'
import FlickeringGrid from '@/components/inspira-ui/flickering-grid.vue'
import { showDate } from '@/lib/date-field'
import { formatRupiah } from '@/lib/format-id'

import type { PayState } from '../billing-history/data/data'

import { statuses } from '../billing-history/data/data'
import CopyOrderId from '../copy-order-id.vue'

interface Props {
  cardNo: number
  orderId: string
  price: number
  invoiceNo: string
  state: PayState
  updatedAt: string
  description?: string
}
const props = defineProps<Props>()

const cardNo = computed(() => `**${props.cardNo.toString().slice(2)}`)

const state = computed(() => props.state)
const currentState = computed(() => {
  return statuses.find(item => item.value === state.value)
})
</script>

<template>
  <div class="w-full font-mono rounded-lg shadow-sm bg-background">
    <header class="relative p-5">
      <h1 class="text-lg">
        Kartu tagihan {{ cardNo }}
      </h1>
      <CopyOrderId v-if="orderId" :order-id="orderId" class="mt-1" />

      <div class="numeric mt-6 text-2xl sm:text-3xl">
        <span class="font-medium whitespace-nowrap">{{ formatRupiah(price) }}</span>
      </div>
    </header>
    <div class="p-6 border-t ">
      <div class="">
        <h2 class="mb-2 text-xl font-extralight">
          Terakhir diperbarui
        </h2>
        <div class="text-xl">
          {{ showDate(updatedAt) }}
        </div>
      </div>
      <div class="w-[1px] bg-stone-200" />
    </div>

    <main class="main relative border-t p-6 flex flex-col gap-8 bg-center">
      <FlickeringGrid
        class="absolute top-0 left-0 w-full h-full [mask-image:radial-gradient(450px_circle_at_center,white,transparent)]"
        :square-size="4"
        :grid-gap="2"
        color="#60A5FA"
      />
      <div class="step grid grid-cols-[50px_1fr]">
        <component :is="currentState?.icon" :data-tone="toneOf('billing', currentState?.value)" class="size-8 text-(--tone-dot)" />
        <div>
          <h2 class="text-xl">
            {{ currentState?.label }}
          </h2>
          <p>{{ showDate(updatedAt) }}</p>
        </div>
      </div>
    </main>
    <div class="p-6 border-t">
      <div class="text-muted-foreground">
        <h2 class="mt-6 text-xl font-extralight">
          Catatan
        </h2>
        <p class="text-sm">
          Tagihan #{{ invoiceNo }}
        </p>
        <p class="text-sm">
          {{ description }}
        </p>
      </div>
    </div>
  </div>
</template>
