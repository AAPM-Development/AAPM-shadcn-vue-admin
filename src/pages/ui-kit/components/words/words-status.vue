<script setup lang="ts">
import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import WaitRing from '@/components/aapm/kit/WaitRing.vue'
import { celebrate, layoutDeck, MorphIcon, RollingNumber } from '@/components/aapm/motion/words'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'

import WordCard from './word-card.vue'
import WordsStatusMore from './words-status-more.vue'

const SetProgress = defineAsyncComponent(() => import('./words-status-progress.vue'))
const SetSensors = defineAsyncComponent(() => import('./words-status-sensors.vue'))

const ready = shallowRef(false)
let wait = 0
function load() {
  clearTimeout(wait)
  ready.value = false
  wait = window.setTimeout(() => (ready.value = true), 1800)
}
onBeforeUnmount(() => clearTimeout(wait))

/* Optimistic, with the honest way back */
const liked = shallowRef(false)
const message = shallowRef('')
let tries = 0
function like() {
  liked.value = !liked.value
  message.value = ''
  if (++tries % 3 === 0) {
    setTimeout(() => {
      liked.value = !liked.value
      message.value = 'Belum tersimpan. Periksa koneksi.'
    }, 700)
  }
}

const sent = shallowRef(0)
let upload = 0
function send() {
  clearInterval(upload)
  sent.value = 0
  upload = window.setInterval(() => {
    sent.value = Math.min(100, sent.value + 8 + Math.random() * 14)
    if (sent.value >= 100)
      clearInterval(upload)
  }, 260)
}
onBeforeUnmount(() => clearInterval(upload))

const share = shallowRef(0)
const BARS = [54, 61, 58, 72, 69, 83, 91]
const party = useTemplateRef<{ $el: HTMLElement }>('party')

const copied = shallowRef(false)
async function copy() {
  await navigator.clipboard.writeText('8730 1122 0945')
  copied.value = true
  setTimeout(() => (copied.value = false), 1600)
}

/* Deck */
const NEWS = ['Stok pakan diperbarui', 'Faktur terkirim', 'Panen pagi tercatat', 'Suhu kandang normal']
const cards = ref([0, 1, 2])
let made = 3
const deck = useTemplateRef<HTMLElement>('deck')
const open = shallowRef(false)
async function arrange() {
  await nextTick()
  if (deck.value)
    layoutDeck(deck.value, { open: open.value })
}
function push() {
  cards.value = [...cards.value, made++].slice(-4)
  void arrange()
}
watch(open, arrange)
onMounted(arrange)

const working = shallowRef(false)
function analyse() {
  working.value = true
  setTimeout(() => (working.value = false), 5000)
}
</script>

<template>
  <WordCard id="shimmer" @play="load">
    <div class="mw-swap w-full max-w-64 *:w-full">
      <div class="flex items-center gap-3" :data-off="ready || undefined">
        <Skeleton class="size-11 rounded-full" /><div class="grid flex-1 gap-2">
          <Skeleton class="h-4 w-3/4" /><Skeleton class="h-3 w-1/2" />
        </div>
      </div>
      <div class="flex items-center gap-3" :data-off="!ready || undefined">
        <Avatar class="size-11">
          <AvatarFallback>KG</AvatarFallback>
        </Avatar><div>
          <p class="font-medium">
            Kepala gudang
          </p><p class="text-sm text-muted-foreground">
            Shift pagi
          </p>
        </div>
      </div>
    </div>
  </WordCard>
  <WordCard id="optimistic" hint="Setiap ketiga gagal">
    <div class="grid justify-items-center gap-3">
      <Button variant="outline" :aria-pressed="liked" @click="like">
        <AapmIcon name="star" :size="16" class="aapm-motion" :class="liked && 'scale-115 fill-current text-(--warning-fill)'" />{{ liked ? 'Ditandai' : 'Tandai' }}
      </Button>
      <p role="status" class="min-h-5 text-sm text-danger">
        {{ message }}
      </p>
    </div>
  </WordCard>
  <WordCard id="svg-check" v-slot="{ take }">
    <svg :key="take" class="mw-draw size-24 text-success" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M24 4A20 20 0 1 1 24 44A20 20 0 1 1 24 4" pathLength="1" /><path d="M15 25L21.5 31.5L33.5 18" pathLength="1" style="animation-delay: 320ms" />
    </svg>
  </WordCard>
  <WordCard id="progress-fluid" @play="send">
    <div class="grid w-full max-w-64 gap-2 text-sm">
      <p class="flex justify-between">
        Mengunggah foto <RollingNumber :value="Math.round(sent)" suffix="%" />
      </p>
      <Progress :model-value="sent" aria-label="Unggahan" />
    </div>
  </WordCard>
  <WordCard id="circular-meter" @play="take => (share = [0.82, 0.46, 0.94][(take - 1) % 3]!)">
    <div class="relative grid size-32 place-items-center">
      <svg class="mw-meter absolute inset-0 -rotate-90" viewBox="0 0 100 100" fill="none" stroke-width="9" stroke-linecap="round" :style="{ '--mw-value': share }" aria-hidden="true">
        <circle cx="50" cy="50" r="44" class="stroke-muted" /><circle cx="50" cy="50" r="44" pathLength="1" class="stroke-primary" />
      </svg>
      <RollingNumber :value="Math.round(share * 100)" suffix="%" class="font-display text-2xl font-semibold" />
    </div>
  </WordCard>
  <WordCard id="chart-grow" v-slot="{ take }">
    <div :key="take" class="mw-grow flex h-32 items-end gap-2" role="img" aria-label="Produksi tujuh hari, naik dari 54 ke 91 persen">
      <span v-for="(b, i) in BARS" :key="i" class="w-6 rounded-t-md" :class="i === BARS.length - 1 ? 'bg-primary' : 'bg-primary/35'" :style="{ 'height': `${b}%`, '--i': i }" />
    </div>
  </WordCard>
  <WordCard id="celebrate" hint="Tekan tombolnya">
    <Button ref="party" @click="celebrate(party!.$el)">
      <AapmIcon name="target" :size="16" />Target November tercapai
    </Button>
  </WordCard>
  <WordCard id="snippet-copy" hint="Salin nomornya">
    <div class="flex items-center gap-2 rounded-xl border py-1.5 ps-4 pe-1.5">
      <span class="numeric font-medium">8730 1122 0945</span>
      <Button variant="ghost" size="icon" :aria-label="copied ? 'Tersalin' : 'Salin nomor rekening'" :class="copied && 'text-success'" @click="copy">
        <MorphIcon :name="copied ? 'check' : 'copy'" :size="18" spring="snap" />
      </Button>
    </div>
  </WordCard>
  <WordCard id="toast-stack" @play="take => take > 1 && push()">
    <div ref="deck" class="mw-deck h-40 w-full max-w-64" tabindex="0" aria-label="Pemberitahuan" @mouseenter="open = true" @mouseleave="open = false" @focus="open = true" @blur="open = false">
      <p v-for="c in cards" :key="c" class="flex h-11 items-center gap-2 rounded-xl border bg-card px-3 text-sm shadow-(--elevation-pop)">
        <AapmIcon name="success" :size="16" class="shrink-0 text-success" />{{ NEWS[c % NEWS.length] }}
      </p>
    </div>
  </WordCard>
  <WordCard id="pulse-beacon" hint="Selama sensor hidup">
    <p class="flex items-center gap-3 font-medium">
      <span class="mw-beacon size-2.5 bg-(--success-fill)" />Sensor kandang A, 27,4 °C
    </p>
  </WordCard>
  <WordCard id="border-beam" @play="analyse">
    <div class="mw-beam w-full max-w-72 rounded-xl border bg-card p-4" :data-active="working || undefined">
      <p class="text-sm font-medium">
        Mengapa pakan naik pekan ini?
      </p>
      <p class="text-sm text-muted-foreground">
        {{ working ? 'Menganalisis 14 laporan…' : 'Tiga kandang memasuki puncak produksi.' }}
      </p>
    </div>
  </WordCard>
  <WordCard id="avatar-group" hint="Arahkan penunjuk">
    <div class="mw-avatars" tabindex="0" role="group" aria-label="Admin gudang, keuangan, kandang, dan 4 orang lain">
      <Avatar v-for="(n, i) in ['AG', 'AK', 'KD', '+4']" :key="n" class="size-11 ring-2 ring-card" :style="{ '--i': i }">
        <AvatarFallback>{{ n }}</AvatarFallback>
      </Avatar>
    </div>
  </WordCard>
  <WordCard id="wait-ring" hint="Selama menunggu">
    <div class="grid justify-items-center gap-3 text-sm text-muted-foreground">
      <WaitRing class="size-16" />Memuat data…
    </div>
  </WordCard>
  <WordsStatusMore />
  <SetProgress />
  <SetSensors />
</template>
