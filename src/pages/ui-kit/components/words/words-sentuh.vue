<script setup lang="ts">
import type { SpringName } from '@/components/aapm/motion/words'

import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import { dock, drag, layoutDeck, magnetic, play, release, ripple, rubberband, spotlight, SPRINGS, swipeDismiss, swipeRow, tilt, useWord } from '@/components/aapm/motion/words'
import { Button } from '@/components/ui/button'
import { Carousel, CarouselContent, CarouselItem } from '@/components/ui/carousel'

import WordCard from './word-card.vue'
import WordsSentuhMore from './words-sentuh-more.vue'

const SetPointer = defineAsyncComponent(() => import('./words-sentuh-pointer.vue'))
const SetManipulate = defineAsyncComponent(() => import('./words-sentuh-manipulate.vue'))

const wave = useTemplateRef<HTMLElement>('wave')
useWord(wave, ripple)

/* Springs side by side */
const names = Object.keys(SPRINGS) as SpringName[]
const lanes = useTemplateRef<HTMLElement[]>('lanes')
let right = false
function race() {
  lanes.value?.forEach((ball, i) => {
    const way = `${ball.parentElement!.clientWidth - ball.offsetWidth}px`
    ball.style.transform = right ? '' : `translateX(${way})`
    play(ball, { transform: right ? [`translateX(${way})`, 'none'] : ['none', `translateX(${way})`] }, { spring: names[i] })
  })
  right = !right
}

/* Rubber band */
const band = useTemplateRef<HTMLElement>('band')
useWord(band, (el) => {
  const move = (y: number) => (el.style.transform = y ? `translateY(${y}px)` : '')
  let stop = () => {}
  const end = drag(el, {
    axis: 'y',
    onStart: () => stop(),
    onMove: d => move(rubberband(d, 120)),
    onEnd: (d, v) => (stop = release(rubberband(d, 120), 0, v * 0.3, move).stop),
  })
  return () => {
    stop()
    end()
  }
})

const pull = useTemplateRef<HTMLElement>('pull')
useWord(pull, magnetic)
const tilted = useTemplateRef<HTMLElement>('tilted')
useWord(tilted, tilt)
const lit = useTemplateRef<HTMLElement>('lit')
useWord(lit, el => [...el.children].map(c => spotlight(c as HTMLElement)).reduce((all, stop) => () => {
  all()
  stop()
}, () => {}))
const bar = useTemplateRef<HTMLElement>('bar')
useWord(bar, dock)

/* Swipe actions */
const row = useTemplateRef<HTMLElement>('row')
const opened = shallowRef(false)
let rowWord: ReturnType<typeof swipeRow> | undefined
useWord(row, el => (rowWord = swipeRow(el, { width: 144, onToggle: on => (opened.value = on) })))

/* Dismiss */
const gone = shallowRef(false)
const note = useTemplateRef<HTMLElement>('note')
useWord(note, el => swipeDismiss(el, () => (gone.value = true)))

/* Card stack */
const PAPERS = ['Cuti admin, 2 hari', 'Lembur gudang, 14 jam', 'Perbaikan kipas', 'Pesanan vaksin ND']
const papers = ref(PAPERS.map((text, id) => ({ text, id })))
let nextId = PAPERS.length
const pile = useTemplateRef<HTMLElement>('pile')
let stopTop = () => {}
async function settlePile() {
  await nextTick()
  if (!pile.value)
    return
  const cards = [...pile.value.children] as HTMLElement[]
  layoutDeck(pile.value, { peek: -10 })
  stopTop()
  const top = cards.at(-1)
  if (top) {
    stopTop = swipeDismiss(top.firstElementChild as HTMLElement, () => {
      const [last] = papers.value.slice(-1)
      papers.value = [{ text: last!.text, id: nextId++ }, ...papers.value.slice(0, -1)]
      void settlePile()
    })
  }
}
onMounted(settlePile)
onBeforeUnmount(() => stopTop())
</script>

<template>
  <WordCard id="tactile" hint="Tekan dan tahan">
    <button type="button" class="rounded-xl border bg-background px-6 py-4 font-medium aapm-press aapm-focus">
      Tekan saya
    </button>
  </WordCard>
  <WordCard id="ripple" hint="Tekan di mana saja">
    <button ref="wave" type="button" class="mw-ripple h-28 w-full max-w-72 rounded-xl bg-success-soft font-medium text-success aapm-focus">
      Setujui penerimaan
    </button>
  </WordCard>
  <WordCard id="spring" @play="race">
    <ul class="grid w-full max-w-72 gap-2">
      <li v-for="n in names" :key="n" class="grid grid-cols-[3.5rem_1fr] items-center gap-3 text-xs text-muted-foreground">
        {{ n }}
        <span class="rounded-full bg-muted"><span ref="lanes" class="block size-5 rounded-full bg-primary" /></span>
      </li>
    </ul>
  </WordCard>
  <WordCard id="rubberband" hint="Tarik ke atas atau bawah">
    <div ref="band" class="grid h-24 w-full max-w-64 cursor-grab touch-none place-items-center rounded-xl border bg-background text-sm font-medium select-none active:cursor-grabbing">
      Tarik kartu ini
    </div>
  </WordCard>
  <WordCard id="inertia-snap" hint="Geser cepat">
    <Carousel class="w-full max-w-80" :opts="{ align: 'center', loop: true }">
      <CarouselContent>
        <CarouselItem v-for="k in ['A', 'B', 'C', 'D', 'E']" :key="k" class="basis-3/5">
          <div class="grid h-28 cursor-grab place-items-center rounded-xl border bg-background font-display text-2xl font-semibold select-none">
            Kandang {{ k }}
          </div>
        </CarouselItem>
      </CarouselContent>
    </Carousel>
  </WordCard>
  <WordCard id="magnetic" hint="Dekati tombolnya">
    <span ref="pull" class="inline-block p-6"><Button size="lg">Mulai panen</Button></span>
  </WordCard>
  <WordCard id="tilt-3d" hint="Gerakkan penunjuk">
    <div ref="tilted" class="mw-spotlight grid h-36 w-full max-w-60 content-between rounded-2xl border bg-card p-4 shadow-(--elevation-pop)">
      <AapmIcon name="eggTray" :size="28" class="text-primary" />
      <p class="font-semibold">
        Telur omega
      </p>
    </div>
  </WordCard>
  <WordCard id="spotlight-card" hint="Gerakkan penunjuk">
    <div ref="lit" class="grid w-full grid-cols-2 gap-2">
      <div v-for="[icon, label] in ([['farmSite', 'Farm'], ['warehouse', 'Gudang'], ['finance', 'Keuangan'], ['hr', 'SDM']] as const)" :key="label" class="mw-spotlight flex h-20 items-end gap-2 rounded-xl border p-3 text-sm font-medium">
        <AapmIcon :name="icon" :size="18" />{{ label }}
      </div>
    </div>
  </WordCard>
  <WordCard id="floating-dock" hint="Gerakkan penunjuk">
    <div ref="bar" class="flex items-end gap-2 rounded-2xl border bg-background p-2 shadow-(--elevation-pop)">
      <button v-for="[icon, label] in ([['farmSite', 'Farm'], ['egg', 'Telur'], ['truck', 'Pengiriman'], ['cash', 'Kas'], ['reports', 'Laporan']] as const)" :key="label" type="button" :aria-label="label" class="grid size-11 origin-bottom place-items-center rounded-xl border bg-card text-primary aapm-focus">
        <AapmIcon :name="icon" :size="20" />
      </button>
    </div>
  </WordCard>
  <WordCard id="swipe-actions" hint="Geser baris ke kiri">
    <div class="relative w-full max-w-80 overflow-clip rounded-xl border">
      <div class="absolute inset-y-0 end-0 grid w-36 grid-cols-2 text-sm font-medium" :inert="!opened">
        <button type="button" class="bg-info-soft text-info aapm-focus" @click="rowWord?.close()">
          Arsip
        </button>
        <button type="button" class="bg-danger-soft text-danger aapm-focus" @click="rowWord?.close()">
          Hapus
        </button>
      </div>
      <div ref="row" class="relative flex items-center gap-3 bg-card p-3 select-none">
        <span class="min-w-0 flex-1"><span class="block truncate text-sm font-medium">Laporan panen pagi</span><span class="block truncate text-xs text-muted-foreground">Kandang A, 12.480 butir</span></span>
        <Button variant="ghost" size="icon-sm" :aria-expanded="opened" aria-label="Aksi baris" @click="opened ? rowWord?.close() : rowWord?.open()">
          <AapmIcon name="more" :size="16" />
        </Button>
      </div>
    </div>
  </WordCard>
  <WordCard id="swipe-dismiss" hint="Lempar ke samping">
    <div v-if="!gone" ref="note" class="flex w-full max-w-72 cursor-grab items-center gap-3 rounded-xl border bg-card p-3 shadow-(--elevation-pop) select-none active:cursor-grabbing">
      <AapmIcon name="success" :size="18" class="shrink-0 text-success" />
      <span class="min-w-0 flex-1 text-sm">Faktur terkirim</span>
      <Button variant="ghost" size="icon-sm" aria-label="Tutup" @click="gone = true">
        <AapmIcon name="reject" :size="14" />
      </Button>
    </div>
    <Button v-else variant="outline" size="sm" @click="gone = false">
      Tampilkan lagi
    </Button>
  </WordCard>
  <WordCard id="card-stack" hint="Lempar kartu teratas">
    <div ref="pile" class="mw-deck h-28 w-full max-w-64">
      <div v-for="p in papers" :key="p.id">
        <div class="grid h-24 cursor-grab place-items-center rounded-xl border bg-card text-sm font-medium shadow-(--elevation-pop) select-none active:cursor-grabbing">
          {{ p.text }}
        </div>
      </div>
    </div>
  </WordCard>
  <WordsSentuhMore />
  <SetPointer />
  <SetManipulate />
</template>
