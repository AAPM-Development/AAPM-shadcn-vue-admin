<script setup lang="ts">
import AnimatedNumber from '@/components/aapm/motion/animated-number.vue'
import { revealText, RollingNumber, scramble, streamText } from '@/components/aapm/motion/words'
import { Button } from '@/components/ui/button'

import WordCard from './word-card.vue'
import WordsTeksMore from './words-teks-more.vue'

const SetTypography = defineAsyncComponent(() => import('./words-teks-typography.vue'))

const lines = useTemplateRef<HTMLElement>('lines')
const words = useTemplateRef<HTMLElement>('words')
const answer = useTemplateRef<HTMLElement>('answer')
const code = useTemplateRef<HTMLElement>('code')

let stream: ReturnType<typeof streamText> | undefined
let pieces = 0
function speak() {
  stream?.stop()
  clearInterval(pieces)
  answer.value!.textContent = ''
  const out = stream = streamText(answer.value!)
  const text = ['Produksi kandang A naik 2,4% ', 'dibanding pekan lalu. ', 'Pakan per butir tetap, ', 'jadi kenaikan ini berasal ', 'dari umur puncak ayam.']
  out.push(text.shift()!)
  pieces = window.setInterval(() => {
    const next = text.shift()
    if (next)
      return out.push(next)
    clearInterval(pieces)
    void out.end()
  }, 320)
}
onBeforeUnmount(() => {
  clearInterval(pieces)
  stream?.stop()
})

const LOTS = ['LOT-7K2P-0925', 'LOT-9QX4-1108', 'LOT-3MH8-0217']
const stock = shallowRef(18240)
const STEPS = ['Membaca laporan panen', 'Membandingkan pekan lalu', 'Menyusun ringkasan']
const step = shallowRef(0)
let thinking = 0
function think() {
  clearInterval(thinking)
  step.value = 0
  thinking = window.setInterval(() => {
    if (++step.value >= STEPS.length)
      clearInterval(thinking)
  }, 1500)
}
onBeforeUnmount(() => clearInterval(thinking))
</script>

<template>
  <WordCard id="masked-text" @play="revealText(lines!, { by: 'lines' })">
    <p ref="lines" class="max-w-72 text-center font-display text-3xl leading-tight font-semibold tracking-display text-balance">
      Setiap butir tercatat sejak pagi.
    </p>
  </WordCard>
  <WordCard id="word-stagger" @play="revealText(words!, { by: 'words' })">
    <p ref="words" class="max-w-72 text-center text-xl text-balance">
      Data yang rapi hari ini, keputusan yang tenang besok.
    </p>
  </WordCard>
  <WordCard id="typewriter" @play="speak">
    <p ref="answer" aria-live="off" class="min-h-24 w-full max-w-72 self-start text-sm leading-relaxed" />
  </WordCard>
  <WordCard id="text-scramble" @play="take => scramble(code!, LOTS[(take - 1) % 3]!)">
    <p ref="code" class="font-mono text-xl font-medium">
      LOT-0000-0000
    </p>
  </WordCard>
  <WordCard id="rolling" @play="take => take > 1 && (stock += 1375)">
    <div class="grid justify-items-center gap-3">
      <RollingNumber :value="stock" suffix=" kg" class="font-display text-4xl font-semibold" />
      <div class="flex gap-2">
        <Button variant="outline" size="sm" @click="stock -= 640">
          Pakai 640
        </Button>
        <Button variant="outline" size="sm" @click="stock += 1375">
          Terima 1.375
        </Button>
      </div>
    </div>
  </WordCard>
  <WordCard id="count-up" v-slot="{ take }">
    <p class="font-display text-5xl font-semibold tracking-display">
      <AnimatedNumber :key="take" :value="34145" :format="n => Math.round(n).toLocaleString('id-ID')" />
    </p>
  </WordCard>
  <WordCard id="knockout" hint="Mengalir perlahan">
    <p class="mw-knockout font-display text-6xl font-bold tracking-display">
      97,4%
    </p>
  </WordCard>
  <WordCard id="underline" hint="Arahkan penunjuk">
    <p class="max-w-72 text-center text-sm">
      Harga mengikuti <a href="#kata-underline" class="mw-underline font-medium text-primary">daftar harga Desember</a> yang sudah disetujui.
    </p>
  </WordCard>
  <WordCard id="ai-reasoning" @play="think">
    <ol class="grid w-full max-w-64 gap-2 text-sm">
      <li v-for="(s, i) in STEPS" :key="s" class="flex items-center gap-2" :class="i > step && 'opacity-40'">
        <span class="grid size-5 shrink-0 place-items-center">
          <svg v-if="i < step" class="mw-draw size-4 text-success" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5L10 17.5L19 7" pathLength="1" /></svg>
          <span v-else class="size-1.5 rounded-full bg-muted-foreground" />
        </span>
        <span :class="i === step && 'mw-think'">{{ s }}{{ i === step ? '…' : '' }}</span>
      </li>
    </ol>
  </WordCard>
  <WordsTeksMore />
  <SetTypography />
</template>
