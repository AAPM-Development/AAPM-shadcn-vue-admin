<script setup lang="ts">
import { delta, MorphIcon, RollingNumber, rotateWords, useWord } from '@/components/aapm/motion/words'

import WordCard from './word-card.vue'

const turning = useTemplateRef<HTMLElement>('turning')
useWord(turning, el => rotateWords(el, ['ERP', 'SDM', 'Kandang', 'Gudang']))

const marked = shallowRef(false)
function mark() {
  marked.value = false
  requestAnimationFrame(() => requestAnimationFrame(() => (marked.value = true)))
}

/* Delta: the price of the day moves, and says which way */
const price = shallowRef(27_450)
const change = shallowRef(0)
const figure = useTemplateRef<HTMLElement>('figure')
function quote(take: number) {
  if (take < 2)
    return
  change.value = [150, -300, 200, -100][take % 4]!
  price.value += change.value
  delta(figure.value!, change.value)
}
</script>

<template>
  <WordCard id="rotate-words" v-slot="{ take }">
    <p class="font-display text-2xl font-semibold">
      Satu akun untuk <span :key="take" ref="turning" class="text-primary">ERP</span>
    </p>
  </WordCard>
  <WordCard id="highlight" @play="mark">
    <p class="max-w-64 text-lg text-pretty">
      Produksi naik <span class="mw-highlight" :data-mw-on="marked || undefined">2,4% pekan ini</span>, tertinggi sejak Maret.
    </p>
  </WordCard>
  <WordCard id="delta" @play="quote">
    <div class="grid justify-items-center gap-1">
      <p class="text-sm text-muted-foreground">
        Harga telur per kg
      </p>
      <p class="font-display text-3xl font-semibold">
        <span ref="figure"><RollingNumber :value="price" prefix="Rp " /></span>
      </p>
      <p class="flex min-h-5 items-center gap-1 text-sm text-muted-foreground" role="status">
        <template v-if="change">
          <MorphIcon :name="change > 0 ? 'up' : 'down'" :size="14" />{{ change > 0 ? 'Naik' : 'Turun' }} Rp {{ Math.abs(change) }}
        </template>
      </p>
    </div>
  </WordCard>
</template>
