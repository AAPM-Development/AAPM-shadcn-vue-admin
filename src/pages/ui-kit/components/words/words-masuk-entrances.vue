<script setup lang="ts">
import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import { illustrations } from '@/components/aapm/kit/illustrations'
import { useWord } from '@/components/aapm/motion/words'
import { blurIn, carousel, clipReveal, coachMarks, curtain, details, emptyState, hoverCard, refuseDismiss, stackSheets, staggerFrom } from '@/components/aapm/motion/words/entrances'
import { Button } from '@/components/ui/button'

import WordCard from './word-card.vue'

const headline = useTemplateRef<HTMLElement>('headline')
useWord(headline, blurIn)

const photo = useTemplateRef<HTMLElement>('photo')
const SIDES = ['left', 'top', 'center', 'right'] as const
const uncover = (take: number) => clipReveal(photo.value!, { from: SIDES[take % SIDES.length] })

const link = useTemplateRef<HTMLElement>('link')
const peek = useTemplateRef<HTMLElement>('peek')
useWord(link, el => hoverCard(el, peek.value!))

/* Coach marks on a small form */
const tourAt = useTemplateRef<HTMLElement>('tourAt')
let tour: ReturnType<typeof coachMarks> | undefined
useWord(tourAt, (el) => {
  const [a, b, c] = [...el.querySelectorAll('[data-tour]')]
  return tour = coachMarks([
    { target: a!, title: 'Pilih kandang dulu', text: 'Semua catatan hari ini masuk ke kandang yang dipilih di sini.' },
    { target: b!, title: 'Isi jumlah butir', text: 'Telur retak dihitung terpisah di langkah berikutnya.' },
    { target: c!, title: 'Simpan', text: 'Catatan bisa diperbaiki sampai pukul 20.00.' },
  ])
})

const slides = useTemplateRef<HTMLElement>('slides')
useWord(slides, el => carousel(el))
const PHOTOS = [['produksi', 'Produksi'], ['gudang', 'Gudang'], ['pakan', 'Pakan'], ['penjualan', 'Penjualan']] as const

const stack = useTemplateRef<HTMLElement>('stack')
const layers = shallowRef(1)
useWord(stack, stackSheets)
const SHEETS = ['Pesanan jagung', 'Pilih pemasok', 'Pemasok baru']

const empty = useTemplateRef<HTMLElement>('empty')
useWord(empty, emptyState)

/* Curtain: a small app that takes a second to start */
const stageOf = useTemplateRef<HTMLElement>('stageOf')
function open() {
  const cover = document.createElement('div')
  cover.className = 'absolute inset-0 z-10 grid place-items-center bg-primary font-display font-semibold text-primary-foreground'
  cover.textContent = 'AAPM'
  stageOf.value!.querySelector(':scope > .bg-primary')?.remove()
  stageOf.value!.append(cover)
  void curtain(cover, new Promise(resolve => setTimeout(resolve, 900)))
}

const strict = useTemplateRef<HTMLDialogElement>('strict')
useWord(strict, refuseDismiss)

const cells = useTemplateRef<HTMLElement[]>('cells')
const ripple = (event: MouseEvent) => staggerFrom(cells.value!, event.currentTarget as HTMLElement)

const faq = useTemplateRef<HTMLDetailsElement[]>('faq')
watch(faq, (all, _, onCleanup) => {
  const stops = all?.map(details) ?? []
  onCleanup(() => stops.forEach(stop => stop()))
}, { immediate: true, flush: 'post' })
const QUESTIONS = [['Kapan panen dicatat?', 'Dua kali sehari, setelah pengambilan pagi dan sore.'], ['Telur retak masuk ke mana?', 'Dicatat di kolom afkir, tidak mengurangi jumlah panen.'], ['Bisa diperbaiki?', 'Bisa, sampai pukul 20.00 di hari yang sama.']] as const
</script>

<template>
  <WordCard id="blur-in" v-slot="{ take }">
    <p :key="take" ref="headline" class="text-center font-display text-3xl font-semibold text-balance">
      Panen pagi ini 27.450 butir
    </p>
  </WordCard>

  <WordCard id="clip-reveal" @play="uncover">
    <img ref="photo" :src="illustrations['farm-monitoring']" alt="Pemantauan kandang" class="h-40 w-64 rounded-xl bg-muted object-contain p-3">
  </WordCard>

  <WordCard id="hover-card" hint="Tunjuk nama pemasoknya">
    <p class="text-sm">
      Dikirim oleh <a ref="link" href="#kata-hover-card" class="rounded-sm font-medium text-primary underline underline-offset-4 aapm-focus" @click.prevent>UD Sumber Pangan</a>
    </p>
    <div ref="peek" class="mw-hover-card p-4 text-sm" hidden>
      <p class="font-medium">
        UD Sumber Pangan
      </p>
      <p class="text-muted-foreground">
        Pemasok jagung sejak 2019
      </p>
      <dl class="numeric mt-3 grid grid-cols-2 gap-x-6 gap-y-1">
        <dt class="text-muted-foreground">
          Bulan ini
        </dt><dd class="text-end">
          12.600 kg
        </dd>
        <dt class="text-muted-foreground">
          Tepat waktu
        </dt><dd class="text-end">
          96%
        </dd>
      </dl>
    </div>
  </WordCard>

  <WordCard id="coach-mark" hint="Mulai panduannya">
    <div ref="tourAt" class="grid w-full max-w-64 gap-3 text-sm">
      <div data-tour class="flex items-center justify-between rounded-lg border bg-background px-3 py-2">
        Kandang B<AapmIcon name="chevronDown" :size="16" class="text-muted-foreground" />
      </div>
      <div data-tour class="numeric rounded-lg border bg-background px-3 py-2">
        27.450 butir
      </div>
      <div class="flex justify-between">
        <Button size="sm" variant="ghost" @click="tour?.start()">
          Mulai panduan
        </Button>
        <span data-tour><Button size="sm">Simpan</Button></span>
      </div>
    </div>
  </WordCard>

  <WordCard id="carousel" hint="Geser, atau pakai panah">
    <div ref="slides" class="mw-carousel grid w-full max-w-72 gap-1" aria-label="Foto lokasi">
      <div data-mw-track class="rounded-xl border bg-muted aapm-focus">
        <figure v-for="[art, name] in PHOTOS" :key="art" class="grid justify-items-center gap-1 p-3 text-sm">
          <img :src="illustrations[art]" alt="" class="h-28 object-contain"><figcaption>{{ name }}</figcaption>
        </figure>
      </div>
      <div class="order-last flex justify-between">
        <Button data-mw-prev size="icon-sm" variant="ghost" aria-label="Sebelumnya">
          <AapmIcon name="chevronLeft" :size="18" />
        </Button>
        <Button data-mw-next size="icon-sm" variant="ghost" aria-label="Berikutnya">
          <AapmIcon name="chevronRight" :size="18" />
        </Button>
      </div>
    </div>
  </WordCard>

  <WordCard id="sheet-stack" hint="Buka panel berikutnya">
    <div ref="stack" class="relative h-44 w-full max-w-72">
      <section v-for="(name, i) in SHEETS" v-show="i < layers" :key="name" class="mw-stack-sheet absolute inset-x-0 bottom-0 flex h-36 flex-col justify-between rounded-xl border bg-card p-4 text-sm shadow-(--elevation-pop)" :data-state="i < layers ? 'open' : 'closed'" :aria-label="name">
        <p class="font-medium">
          {{ name }}
        </p>
        <div class="flex justify-between">
          <Button size="sm" variant="ghost" :disabled="i === 0" @click="layers = i">
            Tutup
          </Button>
          <Button v-if="i < 2" size="sm" variant="outline" @click="layers = i + 2">
            {{ SHEETS[i + 1] }}
          </Button>
        </div>
      </section>
    </div>
  </WordCard>

  <WordCard id="empty-state" v-slot="{ take }">
    <div :key="take" ref="empty" class="grid justify-items-center gap-2 text-center text-sm">
      <svg viewBox="0 0 96 64" class="h-16 w-24 text-primary" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path pathLength="1" d="M10 40H86L80 58H16Z" /><path pathLength="1" d="M22 40C22 28 27 20 33 20S44 28 44 40" /><path pathLength="1" d="M52 40C52 28 57 20 63 20S74 28 74 40" /><path pathLength="1" d="M37 40C37 26 42 16 48 16S59 26 59 40" />
      </svg>
      <p class="font-medium">
        Belum ada panen hari ini
      </p>
      <Button size="sm">
        Catat panen
      </Button>
    </div>
  </WordCard>

  <WordCard id="curtain" @play="open">
    <div ref="stageOf" class="relative grid h-40 w-full max-w-72 content-center gap-1 overflow-clip rounded-xl border bg-background text-center">
      <p class="font-medium">
        Selamat pagi, Rina
      </p>
      <p class="text-sm text-muted-foreground">
        4 kandang siap dicatat
      </p>
    </div>
  </WordCard>

  <WordCard id="nudge" hint="Buka, lalu tekan di luar dialog">
    <Button variant="outline" @click="strict?.showModal()">
      Tutup periode Desember
    </Button>
    <dialog ref="strict" class="m-auto w-80 max-w-[calc(100vw-2rem)] rounded-2xl border bg-popover p-5 text-sm text-popover-foreground shadow-(--elevation-float) backdrop:bg-foreground/40" aria-label="Tutup periode">
      <p class="text-base font-semibold">
        Tutup periode Desember?
      </p>
      <p class="mt-1 text-muted-foreground">
        Jurnal bulan ini tidak bisa diubah lagi setelah ditutup.
      </p>
      <div class="mt-4 flex justify-end gap-2">
        <Button variant="ghost" @click="strict?.close()">
          Belum
        </Button>
        <Button data-mw-primary @click="strict?.close()">
          Tutup periode
        </Button>
      </div>
    </dialog>
  </WordCard>

  <WordCard id="stagger-from" hint="Tekan satu kandang">
    <div class="grid grid-cols-6 gap-1.5" role="group" aria-label="Kandang">
      <button v-for="n in 24" :key="n" ref="cells" type="button" class="numeric grid size-9 place-items-center rounded-md bg-muted text-sm aapm-focus" @click="ripple">
        {{ n }}
      </button>
    </div>
  </WordCard>

  <WordCard id="details" hint="Buka satu pertanyaan">
    <div class="w-full max-w-72 divide-y text-sm">
      <details v-for="[q, a] in QUESTIONS" :key="q" ref="faq" class="mw-details" name="mw-tanya">
        <summary class="rounded-sm py-2.5 font-medium aapm-focus">
          {{ q }}
        </summary>
        <p class="pb-3 text-muted-foreground">
          {{ a }}
        </p>
      </details>
    </div>
  </WordCard>
</template>
