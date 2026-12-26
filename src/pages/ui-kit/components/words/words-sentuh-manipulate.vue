<script setup lang="ts">
import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import { useWord } from '@/components/aapm/motion/words'
import { dragBetween, dragSelect, panZoom, snapCorner, swipeBack, swipePanes, wheelPicker } from '@/components/aapm/motion/words/manipulate'
import { Button } from '@/components/ui/button'

import WordCard from './word-card.vue'

const HOURS = Array.from({ length: 14 }, (_, i) => `${String(5 + i).padStart(2, '0')}.00`)
const wheel = useTemplateRef<HTMLElement>('wheel')
const hour = shallowRef('07.00')
useWord(wheel, el => wheelPicker(el, { start: 2, label: 'Jam pengambilan', onChange: value => (hour.value = value) }))

const PANES = [['Panen', '27.450 butir', 'Naik 2,4% dari kemarin'], ['Pakan', '806 kg', 'Sisa silo untuk 6 hari'], ['Suhu', '28,4 °C', 'Nyaman sejak pagi']] as const
const pane = shallowRef(0)
const track = useTemplateRef<HTMLElement>('track')
let panes: ReturnType<typeof swipePanes> | undefined
useWord(track, el => (panes = swipePanes(el, { onChange: index => (pane.value = index) })))

const page = useTemplateRef<HTMLElement>('page')
const under = useTemplateRef<HTMLElement>('under')
const inside = shallowRef(true)
useWord(page, el => swipeBack(el, () => (inside.value = false), { under: under.value! }))

const frame = useTemplateRef<HTMLElement>('frame')
const plan = useTemplateRef<HTMLElement>('plan')
const scale = shallowRef(1)
let view: ReturnType<typeof panZoom> | undefined
useWord(frame, el => (view = panZoom(el, plan.value!, { label: 'Denah lokasi', onChange: next => (scale.value = next) })))

const trays = useTemplateRef<HTMLElement>('trays')
const picked = shallowRef(0)
useWord(trays, el => dragSelect(el, { onChange: chosen => (picked.value = chosen.length) }))

/* Kanban: the data moves, the page renders it, the word animates what it sees */
const columns = ref([
  { name: 'Rencana', cards: ['Vaksin ND', 'Ganti sekam'] },
  { name: 'Jalan', cards: ['Timbang ayam'] },
  { name: 'Selesai', cards: [] as string[] },
])
const board = useTemplateRef<HTMLElement>('board')
useWord(board, el => dragBetween(el, {
  onMove({ from, to, fromIndex, index }) {
    const at = (list: HTMLElement) => columns.value.find(column => column.name === list.getAttribute('aria-label'))!
    const [card] = at(from).cards.splice(fromIndex, 1)
    at(to).cards.splice(index, 0, card!)
    return nextTick()
  },
}))

const floating = useTemplateRef<{ $el: HTMLElement }>('floating')
useWord(computed(() => floating.value?.$el), el => snapCorner(el, { margin: 12 }))
</script>

<template>
  <WordCard id="wheel-picker" hint="Gulir, atau pakai panah">
    <div class="grid justify-items-center gap-2">
      <ul ref="wheel" class="mw-wheel w-28 rounded-xl text-lg aapm-focus">
        <li v-for="name in HOURS" :key="name">
          {{ name }}
        </li>
      </ul>
      <p role="status" class="text-sm text-muted-foreground">
        Telur diambil pukul {{ hour }}
      </p>
    </div>
  </WordCard>

  <WordCard id="swipe-tabs" hint="Usap ke samping">
    <div class="w-full max-w-64 overflow-clip rounded-xl border bg-background">
      <div class="relative grid grid-cols-3 border-b text-sm" role="group" aria-label="Ringkasan">
        <button v-for="([name], i) in PANES" :key="name" type="button" class="py-2 aapm-focus" :class="pane === i ? 'font-medium' : 'text-muted-foreground'" :aria-pressed="pane === i" @click="panes?.goTo(i)">
          {{ name }}
        </button>
      </div>
      <div class="overflow-clip">
        <div ref="track" class="mw-panes cursor-grab">
          <div v-for="[name, figure, note] in PANES" :key="name" class="grid gap-1 p-4 select-none">
            <p class="numeric font-display text-2xl font-semibold">
              {{ figure }}
            </p>
            <p class="text-sm text-muted-foreground">
              {{ note }}
            </p>
          </div>
        </div>
        <span class="mx-1 mb-1 block h-1 w-[calc(33.333%-0.5rem)] rounded-full bg-primary" :style="{ transform: `translateX(calc(${pane} * (100% + 0.5rem)))` }" aria-hidden="true" />
      </div>
    </div>
  </WordCard>

  <WordCard id="swipe-back" hint="Tarik tepi kiri ke kanan">
    <div class="relative h-44 w-full max-w-56 overflow-clip rounded-2xl border bg-muted text-sm">
      <div ref="under" class="absolute inset-0 bg-background p-4">
        <p class="font-medium">
          Daftar faktur
        </p>
        <button type="button" class="mt-2 flex w-full items-center justify-between rounded-lg border px-3 py-2 aapm-focus" @click="inside = true">
          INV-0412<AapmIcon name="chevronRight" :size="16" />
        </button>
      </div>
      <div v-if="inside" ref="page" class="mw-page absolute inset-0 bg-card p-4">
        <button type="button" class="flex items-center gap-1 rounded-sm text-primary aapm-focus" @click="inside = false">
          <AapmIcon name="chevronLeft" :size="16" />Faktur
        </button>
        <p class="mt-3 font-medium">
          INV-0412
        </p>
        <p class="numeric text-muted-foreground">
          UD Sumber Telur, Rp 1.250.000
        </p>
      </div>
    </div>
  </WordCard>

  <WordCard id="pan-zoom" hint="Tekan dua kali, lalu geser">
    <div class="grid w-full max-w-72 gap-2">
      <div ref="frame" class="mw-pan-zoom h-40 rounded-xl border bg-background aapm-focus">
        <div ref="plan" class="size-full">
          <svg viewBox="0 0 288 160" class="size-full" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <g class="text-primary"><rect x="20" y="20" width="70" height="34" rx="3" /><rect x="20" y="64" width="70" height="34" rx="3" /><rect x="20" y="108" width="70" height="34" rx="3" /><rect x="190" y="20" width="78" height="56" rx="3" /></g>
            <path class="text-muted-foreground" d="M108 10V150M108 80H190M150 80V150" stroke-dasharray="4 4" /><circle class="text-info" cx="228" cy="118" r="18" />
            <g fill="currentColor" stroke="none" font-size="9" text-anchor="middle"><text x="55" y="40">Kandang A</text><text x="55" y="84">Kandang B</text><text x="55" y="128">Kandang C</text><text x="229" y="51">Gudang</text><text x="228" y="121">Silo</text></g>
          </svg>
        </div>
      </div>
      <div class="flex items-center justify-between text-sm text-muted-foreground">
        <span class="numeric" role="status">{{ Math.round(scale * 100) }}%</span>
        <span class="flex gap-1"><Button size="sm" variant="outline" @click="view?.zoomTo(scale * 1.6)">Perbesar</Button><Button size="sm" variant="ghost" @click="view?.reset()">Utuh</Button></span>
      </div>
    </div>
  </WordCard>

  <WordCard id="drag-select" hint="Tarik bingkai di sela kotak">
    <div class="grid w-full max-w-72 gap-2">
      <div ref="trays" class="mw-select grid grid-cols-4 gap-3 rounded-xl border bg-background p-4" aria-label="Tray telur">
        <span v-for="n in 12" :key="n" data-mw-item class="numeric grid h-9 place-items-center rounded-md border bg-card text-sm">T-{{ String(n).padStart(2, '0') }}</span>
      </div>
      <p role="status" class="text-sm text-muted-foreground">
        {{ picked }} tray dipilih
      </p>
    </div>
  </WordCard>

  <WordCard id="kanban" hint="Seret kartu, atau Spasi lalu panah">
    <div ref="board" class="grid w-full max-w-96 grid-cols-3 gap-2 text-sm">
      <section v-for="column in columns" :key="column.name" class="grid content-start gap-1.5">
        <h4 class="px-1 text-xs text-muted-foreground">
          {{ column.name }}
        </h4>
        <div data-mw-list role="group" :aria-label="column.name" class="grid min-h-36 content-start gap-1.5 rounded-xl bg-muted p-1.5">
          <div v-for="card in column.cards" :key="card" data-mw-card role="group" :aria-label="card" class="rounded-lg border bg-card px-2 py-2">
            {{ card }}
          </div>
        </div>
      </section>
    </div>
  </WordCard>

  <WordCard id="snap-corner" hint="Lempar tombolnya ke sudut lain">
    <div class="relative grid h-44 w-full max-w-72 place-content-center overflow-clip rounded-xl border bg-background p-4 text-center text-sm text-muted-foreground">
      Panen pagi 27.450 butir, sore belum dicatat.
      <Button ref="floating" size="icon" class="absolute rounded-full" aria-label="Bantuan, Alt dan panah memindahkan">
        <AapmIcon name="help" :size="20" />
      </Button>
    </div>
  </WordCard>
</template>
