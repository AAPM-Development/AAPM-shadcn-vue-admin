<script setup lang="ts">
import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import { bump, countdown, ring, RollingNumber, sparkPath, useWord, whenTimed } from '@/components/aapm/motion/words'
import { Button } from '@/components/ui/button'

import WordCard from './word-card.vue'

/* Scan: reading, then locked on */
const found = shallowRef(false)
let reading = 0
function scan() {
  clearTimeout(reading)
  found.value = false
  reading = window.setTimeout(() => (found.value = true), 2600)
}
onBeforeUnmount(() => clearTimeout(reading))

/* Countdown: the button comes back when the time is really over */
const clock = useTemplateRef<HTMLElement>('clock')
const waiting = shallowRef(true)
let timer: ReturnType<typeof countdown> | undefined
useWord(clock, el => (timer = countdown(el, 10, () => (waiting.value = false))))
function resend() {
  waiting.value = true
  timer?.restart()
}
onBeforeUnmount(() => timer?.stop())

const unread = shallowRef(3)
const badge = useTemplateRef<HTMLElement>('badge')
function arrive(take: number) {
  if (take < 2)
    return
  unread.value++
  bump(badge.value!)
}
const bell = useTemplateRef<HTMLElement>('bell')

const WEEK = [54, 61, 58, 72, 69, 83, 91]
const spark = sparkPath(WEEK, 120, 36)

/* A toast that leaves by itself: its bar is the clock */
const toast = useTemplateRef<HTMLElement>('toast')
const shown = shallowRef(0)
useWord(toast, el => whenTimed(el, () => (shown.value = 0)))
</script>

<template>
  <WordCard id="typing" hint="Selama lawan bicara mengetik">
    <div class="grid w-full max-w-64 gap-2 text-sm">
      <p class="justify-self-end rounded-2xl rounded-ee-sm bg-primary px-3 py-2 text-primary-foreground">
        Pakan kandang B sudah datang?
      </p>
      <p class="flex h-9 items-center justify-self-start rounded-2xl rounded-es-sm bg-muted px-3 text-muted-foreground">
        <span class="mw-typing" role="status" aria-label="Admin gudang sedang mengetik"><i /><i /><i /></span>
      </p>
    </div>
  </WordCard>
  <WordCard id="scan" @play="scan">
    <div class="grid justify-items-center gap-3">
      <div class="mw-scan grid size-36 place-items-center rounded-xl bg-muted text-foreground" data-active :data-found="found || undefined">
        <AapmIcon name="qr" :size="64" class="text-muted-foreground" />
      </div>
      <p role="status" class="text-sm" :class="found ? 'text-success' : 'text-muted-foreground'">
        {{ found ? 'Kandang B, flock 24-07' : 'Arahkan kamera ke kode' }}
      </p>
    </div>
  </WordCard>
  <WordCard id="countdown" @play="resend">
    <div class="grid justify-items-center gap-3">
      <div ref="clock" class="relative grid size-16 place-items-center" aria-label="Detik sampai kode bisa dikirim ulang">
        <svg class="absolute inset-0 -rotate-90" viewBox="0 0 100 100" fill="none" stroke-width="8" stroke-linecap="round" aria-hidden="true">
          <circle cx="50" cy="50" r="44" class="stroke-muted" /><circle data-mw-ring cx="50" cy="50" r="44" pathLength="1" class="stroke-primary" />
        </svg>
        <span data-mw-seconds class="numeric font-display text-lg font-semibold" />
      </div>
      <Button variant="outline" size="sm" :disabled="waiting" @click="resend">
        Kirim ulang kode
      </Button>
    </div>
  </WordCard>
  <WordCard id="bump" @play="arrive">
    <span class="relative inline-grid size-12 place-items-center rounded-xl border bg-background" role="img" :aria-label="`Kotak masuk, ${unread} belum dibaca`">
      <AapmIcon name="inbox" :size="22" />
      <span ref="badge" class="numeric absolute -end-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-xs font-semibold text-primary-foreground"><RollingNumber :value="unread" /></span>
    </span>
  </WordCard>
  <WordCard id="ring" @play="take => take > 1 && ring(bell!)">
    <p class="flex items-center gap-3 text-sm font-medium" role="status">
      <span ref="bell" class="inline-grid"><AapmIcon name="bellRing" :size="24" class="text-primary" /></span>Faktur 0412 disetujui
    </p>
  </WordCard>
  <WordCard id="sparkline" v-slot="{ take }">
    <div class="flex items-end gap-4">
      <div>
        <p class="text-sm text-muted-foreground">
          HDP pekan ini
        </p>
        <p class="font-display text-3xl font-semibold">
          91%
        </p>
      </div>
      <svg :key="take" class="mw-spark h-9 w-30 text-primary" viewBox="0 0 120 36" role="img" aria-label="Naik dari 54 ke 91 persen dalam tujuh hari">
        <path :d="spark.d" pathLength="1" /><circle :cx="spark.end[0]" :cy="spark.end[1]" r="3" />
      </svg>
    </div>
  </WordCard>
  <WordCard id="timer" @play="take => (shown = take)">
    <div class="grid min-h-16 w-full max-w-72 content-center">
      <div v-if="shown" :key="shown" ref="toast" class="mw-timed overflow-clip rounded-xl border bg-popover text-sm text-popover-foreground shadow-(--elevation-pop)" role="status">
        <p class="flex items-center justify-between gap-3 py-2 ps-3 pe-2">
          Catatan dihapus
          <Button variant="ghost" size="sm" @click="shown = 0">
            Urungkan
          </Button>
        </p>
        <div class="mw-timer text-primary" style="--mw-time: 5s" />
      </div>
      <p v-else class="text-center text-sm text-muted-foreground">
        Toast sudah pergi.
      </p>
    </div>
  </WordCard>
</template>
