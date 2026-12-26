<script setup lang="ts">
import type { IconName } from '@/components/aapm/icon/registry'

import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import { illustrations } from '@/components/aapm/kit/illustrations'
import { useWord } from '@/components/aapm/motion/words'
import { compare, focusGlide, hoverPill, lens, longPress, scrubNumber, splitter } from '@/components/aapm/motion/words/pointer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

import WordCard from './word-card.vue'

const pair = useTemplateRef<HTMLElement>('pair')
useWord(pair, el => compare(el, { at: 55 }))

const photo = useTemplateRef<HTMLImageElement>('photo')
useWord(photo, el => lens(el, { size: 112 }))

const divider = useTemplateRef<HTMLElement>('divider')
useWord(divider, el => splitter(el, { min: 88, max: 200, start: 120 }))

const menu = useTemplateRef<HTMLElement>('menu')
useWord(menu, el => hoverPill(el))
const MENU: [IconName, string][] = [['production', 'Produksi'], ['feed', 'Pakan'], ['warehouse', 'Gudang'], ['finance', 'Keuangan']]

const ringed = useTemplateRef<HTMLElement>('ringed')
useWord(ringed, focusGlide)

const ration = shallowRef(112)
const scrub = useTemplateRef<HTMLElement>('scrub')
const amount = useTemplateRef<{ $el: HTMLInputElement }>('amount')
useWord(scrub, el => scrubNumber(el, amount.value!.$el))

/* Long press: the same menu from the button, the right mouse button and a resting finger */
const row = useTemplateRef<HTMLElement>('row')
const open = shallowRef(false)
useWord(row, el => longPress(el, () => (open.value = true)))
</script>

<template>
  <WordCard id="compare" hint="Geser garisnya">
    <div ref="pair" class="mw-compare w-full max-w-72 rounded-xl border bg-muted">
      <div data-mw-before class="grid h-40 place-items-center bg-muted text-sm text-muted-foreground">
        <img :src="illustrations.gudang" alt="Gudang sebelum ditata" draggable="false" class="h-32 opacity-50 grayscale">
      </div>
      <div data-mw-after class="grid h-40 place-items-center bg-accent">
        <img :src="illustrations.gudang" alt="Gudang sesudah ditata" draggable="false" class="h-32">
      </div>
      <span data-mw-handle />
    </div>
  </WordCard>

  <WordCard id="lens" hint="Gerakkan di atas gambar">
    <img ref="photo" :src="illustrations['farm-monitoring']" alt="Pemantauan kandang" class="mw-lens-on h-40 w-56 rounded-xl border bg-background object-contain aapm-focus">
  </WordCard>

  <WordCard id="resize-panels" hint="Geser batas tengah">
    <div class="grid h-40 w-full max-w-80 grid-cols-[var(--mw-split,7.5rem)_auto_1fr] overflow-clip rounded-xl border bg-background text-sm">
      <ul class="min-w-0">
        <li v-for="name in ['Kandang A', 'Kandang B', 'Kandang C']" :key="name" class="truncate px-3 py-2">
          {{ name }}
        </li>
      </ul>
      <div ref="divider" class="mw-splitter" />
      <div class="min-w-0 p-3">
        <p class="truncate font-medium">
          Kandang A
        </p>
        <p class="text-muted-foreground">
          7.200 ekor, umur 42 pekan
        </p>
      </div>
    </div>
  </WordCard>

  <WordCard id="hover-pill" hint="Tunjuk tiap menu">
    <div ref="menu" class="grid w-full max-w-56 gap-0.5 rounded-xl border bg-card p-1 text-sm">
      <button v-for="[icon, name] in MENU" :key="name" type="button" class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-start aapm-focus">
        <AapmIcon :name="icon" :size="18" />{{ name }}
      </button>
    </div>
  </WordCard>

  <WordCard id="focus-glide" hint="Klik tombol pertama, lalu tekan Tab">
    <div ref="ringed" class="grid max-w-72 justify-items-center gap-3">
      <div class="flex gap-2">
        <Button size="sm">
          Simpan
        </Button><Button size="sm" variant="outline">
          Simpan dan baru
        </Button>
      </div>
      <div class="flex gap-2">
        <Button size="icon-sm" variant="outline" class="rounded-full" aria-label="Cetak">
          <AapmIcon name="print" :size="16" />
        </Button><Button size="sm" variant="outline">
          Batal
        </Button><Button size="sm" variant="ghost">
          Bantuan
        </Button>
      </div>
    </div>
  </WordCard>

  <WordCard id="scrub-number" hint="Geser tulisan Jatah pakan">
    <div class="grid w-full max-w-56 gap-2 text-sm">
      <label ref="scrub" for="mw-jatah" class="flex w-fit items-center gap-1.5 font-medium">Jatah pakan <span class="text-muted-foreground" aria-hidden="true">↔</span></label>
      <Input id="mw-jatah" ref="amount" v-model="ration" type="number" min="80" max="140" step="1" class="numeric" />
      <p class="numeric text-muted-foreground">
        {{ Number(ration).toLocaleString('id-ID') }} gram per ekor, {{ Math.round(Number(ration) * 7.2).toLocaleString('id-ID') }} kg sehari
      </p>
    </div>
  </WordCard>

  <WordCard id="lift" hint="Tunjuk atau fokus kartunya">
    <a href="#kata-lift" class="mw-lift grid w-56 gap-1 rounded-xl border bg-card p-4 text-sm aapm-focus" @click.prevent>
      <span class="font-medium">Laporan panen</span><span class="text-muted-foreground">Pekan 51, siap dibaca</span>
    </a>
  </WordCard>

  <WordCard id="long-press" hint="Klik kanan, atau tahan di ponsel">
    <div class="relative w-full max-w-64 text-sm">
      <div ref="row" class="flex items-center justify-between rounded-xl border bg-card py-2 ps-3 pe-1.5" tabindex="0" role="group" aria-label="Faktur 0412">
        <span class="font-medium">INV-0412</span>
        <Button size="icon-sm" variant="ghost" aria-label="Menu faktur" :aria-expanded="open" @click="open = !open">
          <AapmIcon name="more" :size="18" />
        </Button>
      </div>
      <ul v-if="open" class="mt-1 rounded-xl border bg-popover p-1 shadow-(--elevation-pop)" aria-label="Aksi faktur">
        <li v-for="name in ['Lihat rincian', 'Kirim pengingat', 'Unduh PDF']" :key="name">
          <button type="button" class="w-full rounded-lg px-3 py-1.5 text-start hover:bg-accent aapm-focus" @click="open = false">
            {{ name }}
          </button>
        </li>
      </ul>
    </div>
  </WordCard>
</template>
