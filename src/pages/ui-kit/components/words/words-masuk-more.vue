<script setup lang="ts">
import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import { flash, flyTo, liveList, RollingNumber, useWord } from '@/components/aapm/motion/words'
import { Button } from '@/components/ui/button'

import WordCard from './word-card.vue'

/* Live list: the buttons only change the data; the list finds out by itself */
const POOL = ['Jagung', 'Dedak', 'Konsentrat', 'Vitamin', 'Tray', 'Vaksin ND', 'Solar']
const feed = ref(POOL.slice(0, 4).map((name, id) => ({ id, name })))
let made = 4
const living = useTemplateRef<HTMLElement>('living')
useWord(living, liveList)
const add = () => feed.value.length < 6 && feed.value.splice(1, 0, { id: made, name: POOL[made++ % POOL.length]! })
const drop = () => feed.value.length > 1 && feed.value.splice(1, 1)
const shuffle = () => (feed.value = [...feed.value.slice(1), feed.value[0]!].reverse())

/* Flash: the row whose figure a save has just changed */
const stock = ref([{ name: 'Jagung', kg: 4200 }, { name: 'Dedak', kg: 1850 }, { name: 'Konsentrat', kg: 960 }])
const stockRows = useTemplateRef<HTMLElement[]>('stockRows')
function receive(take: number) {
  if (take < 2)
    return
  const i = take % stock.value.length
  stock.value[i]!.kg += 250
  flash(stockRows.value![i]!)
}

/* Fly to */
const ITEMS = ['Telur omega', 'Telur ayam kampung', 'Telur asin']
const basket = useTemplateRef<HTMLElement>('basket')
const inBasket = shallowRef(0)
async function put(event: MouseEvent) {
  await flyTo(event.currentTarget as HTMLElement, basket.value!)
  inBasket.value++
}
</script>

<template>
  <WordCard id="live-list" hint="Tambah, hapus, lalu acak">
    <div class="grid w-full max-w-64 gap-3">
      <ul ref="living" class="grid gap-1.5">
        <li v-for="item in feed" :key="item.id" class="rounded-lg border bg-background px-3 py-1.5 text-sm">
          {{ item.name }}
        </li>
      </ul>
      <div class="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" @click="add">
          Tambah
        </Button>
        <Button size="sm" variant="outline" @click="drop">
          Hapus
        </Button>
        <Button size="sm" variant="outline" @click="shuffle">
          Acak
        </Button>
      </div>
    </div>
  </WordCard>
  <WordCard id="flash" @play="receive">
    <ul class="grid w-full max-w-64 text-sm" aria-label="Stok pakan">
      <li v-for="row in stock" :key="row.name" ref="stockRows" class="flex justify-between rounded-md px-3 py-2">
        {{ row.name }}<span class="numeric font-medium"><RollingNumber :value="row.kg" suffix=" kg" /></span>
      </li>
    </ul>
  </WordCard>
  <WordCard id="fly-to" hint="Tekan satu barang">
    <div class="grid w-full max-w-72 gap-4">
      <div class="flex justify-end">
        <span ref="basket" class="flex items-center gap-2 rounded-full border bg-background px-3 py-1.5 text-sm font-medium" role="status">
          <AapmIcon name="receipt" :size="16" />Faktur <RollingNumber :value="inBasket" />
        </span>
      </div>
      <div class="flex flex-wrap gap-2">
        <button v-for="item in ITEMS" :key="item" type="button" class="rounded-lg border bg-card px-3 py-2 text-sm aapm-press aapm-focus" @click="put">
          {{ item }}
        </button>
      </div>
    </div>
  </WordCard>
</template>
