<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { useClipboard } from '@vueuse/core'

import { toneOf } from '@/components/aapm/tone/tones'
import FlickeringGrid from '@/components/inspira-ui/flickering-grid.vue'
import { showDate } from '@/lib/date-field'
import { formatRupiah } from '@/lib/format-id'

import type { PayState } from '../billing-history/data/data'

import { statuses } from '../billing-history/data/data'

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

const orderId = computed(() => props.orderId || '')
const cardNo = computed(() => `**${props.cardNo.toString().slice(2)}`)
const { copy, copied } = useClipboard({ source: orderId })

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
      <div class="flex items-center gap-2 mt-1">
        <p class="text-stone-600">
          {{ orderId }}
        </p>
        <button @click="copy(orderId)">
          <Icon v-if="!copied" icon="carbon:copy" class="duration-300 hover:scale-105" />
          <Icon v-else icon="carbon:checkmark" class="text-green-500 duration-300" />
        </button>
      </div>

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
      <div class="text-stone-500 ">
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
