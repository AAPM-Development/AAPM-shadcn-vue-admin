<script setup lang="ts">
import type { RibbonState } from '@/components/aapm/shell/ribbon'

import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import ErpIllustration from '@/components/aapm/kit/ErpIllustration.vue'
import { autoHide, drawLines, flowLines, isCalm, MorphIcon, parallax, scrollProgress, travel, useWord } from '@/components/aapm/motion/words'
import { loadAnime } from '@/components/aapm/motion/words/anime'
import AuthRibbon from '@/components/aapm/shell/AuthRibbon.vue'
import { Button } from '@/components/ui/button'
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

import WordCard from './word-card.vue'
import WordsAlurMore from './words-alur-more.vue'

const SetWayfinding = defineAsyncComponent(() => import('./words-alur-wayfinding.vue'))

const page = shallowRef(2)
const pages = [1, 2, 3, 4, 5]
const crumbs = shallowRef(false)
const palette = shallowRef(false)

const bar = useTemplateRef<HTMLElement>('bar')
const reader = useTemplateRef<HTMLElement>('reader')
useWord(bar, el => autoHide(el, reader.value!))
const line = useTemplateRef<HTMLElement>('line')
const paper = useTemplateRef<HTMLElement>('paper')
useWord(line, el => scrollProgress(el, paper.value!))
const scenery = useTemplateRef<HTMLElement>('scenery')
const depth = useTemplateRef<HTMLElement>('depth')
useWord(depth, el => parallax(el, scenery.value!))

/* Flow */
const map = useTemplateRef<HTMLElement>('map')
let flow: ReturnType<typeof flowLines> | undefined
useWord(map, el => (flow = flowLines(el)))
async function deliver() {
  await flow?.draw()
  const nodes = [...map.value!.querySelectorAll<HTMLElement>('[data-flow-to]')]
  await flow?.pulse(nodes[0]!)
  await Promise.all(nodes.slice(1).map(n => flow?.pulse(n)))
}

/* Route */
const truck = useTemplateRef<SVGGElement>('truck')
const route = useTemplateRef<SVGPathElement>('route')
const drawing = useTemplateRef<SVGSVGElement>('drawing')

/* One scene, four steps */
const stage = useTemplateRef<HTMLElement>('stage')
async function scene() {
  if (isCalm())
    return
  const { createTimeline, stagger } = await loadAnime()
  const part = (name: string) => stage.value!.querySelectorAll(`[data-part=${name}]`)
  createTimeline({ defaults: { ease: 'out(4)', duration: 420 } })
    .add(part('tray'), { opacity: [0, 1], y: [16, 0] })
    .add(part('egg'), { opacity: [0, 1], y: [-44, 0], ease: 'outBounce', duration: 560, delay: stagger(80) }, '-=160')
    .add(part('label'), { opacity: [0, 1], x: [-10, 0] }, '-=220')
    .add(part('stamp'), { opacity: [0, 1], scale: [1.7, 1], rotate: [-18, -8], duration: 260 }, '-=80')
}

const busy = shallowRef(false)
const ribbon = shallowRef<RibbonState>()
function hurry() {
  busy.value = true
  setTimeout(() => (busy.value = false), 3400)
}
const calm = isCalm()
</script>

<template>
  <WordCard id="sliding-pill" hint="Pindah tab">
    <Tabs default-value="hari">
      <TabsList>
        <TabsTrigger v-for="[v, t] in [['hari', 'Hari'], ['pekan', 'Pekan'], ['bulan', 'Bulan']]" :key="v" :value="v!">
          {{ t }}
        </TabsTrigger>
      </TabsList>
    </Tabs>
  </WordCard>
  <WordCard id="pagination-cursor" hint="Pindah halaman">
    <nav aria-label="Halaman" class="relative flex">
      <span class="mw-cursor absolute inset-y-0 start-0 w-10 rounded-lg bg-primary" :style="{ '--at': page - 1 }" aria-hidden="true" />
      <button v-for="p in pages" :key="p" type="button" class="relative size-10 rounded-lg text-sm font-medium aapm-motion aapm-focus" :class="p === page && 'text-primary-foreground'" :aria-current="p === page ? 'page' : undefined" :aria-label="`Halaman ${p}`" @click="page = p">
        {{ p }}
      </button>
    </nav>
  </WordCard>
  <WordCard id="breadcrumbs-expand" @play="crumbs = !crumbs">
    <ol class="mw-crumbs flex items-center text-sm" :data-open="crumbs || undefined">
      <li>Farm</li>
      <li class="mw-crumb-gap" :aria-hidden="!crumbs">
        <span><i>/</i>Payakumbuh<i>/</i>Kandang A</span>
      </li>
      <li v-if="!crumbs">
        <i>/</i><button type="button" class="rounded px-1 hover:bg-muted aapm-focus" aria-label="Tampilkan jalur lengkap" @click="crumbs = true">
          …
        </button>
      </li>
      <li class="font-medium">
        <i>/</i>Panen
      </li>
    </ol>
  </WordCard>
  <WordCard id="navbar-hide" hint="Gulir isinya">
    <div ref="reader" data-lenis-prevent tabindex="0" aria-label="Contoh halaman panjang" class="relative h-44 w-full max-w-64 overflow-y-auto rounded-xl border">
      <p ref="bar" class="mw-autohide sticky top-0 border-b bg-card px-4 py-2.5 text-sm font-semibold">
        SOP Panen
      </p>
      <div class="grid gap-3 p-4">
        <span v-for="n in 14" :key="n" class="h-3 rounded bg-muted" :class="n % 4 ? 'w-full' : 'w-2/3'" />
      </div>
    </div>
  </WordCard>
  <WordCard id="command-palette" hint="Buka paletnya">
    <Button variant="outline" @click="palette = true">
      <AapmIcon name="search" :size="16" />Cari halaman
    </Button>
    <CommandDialog v-model:open="palette" title="Cari halaman" description="Ketik nama halaman">
      <CommandInput placeholder="Ketik nama halaman" />
      <CommandList aria-label="Halaman">
        <CommandEmpty>Tidak ditemukan.</CommandEmpty>
        <CommandGroup heading="Halaman">
          <CommandItem v-for="t in ['Panen telur', 'Stok pakan', 'Faktur penjualan']" :key="t" :value="t" @select="palette = false">
            {{ t }}
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  </WordCard>
  <WordCard id="flow-line" @play="deliver">
    <div ref="map" class="relative isolate flex w-full max-w-80 items-center justify-between text-xs font-medium *:not-[svg]:relative">
      <span data-flow-to="mw-ka mw-kb" class="grid h-16 w-20 place-content-center justify-items-center gap-1 rounded-xl border bg-card"><AapmIcon name="warehouse" :size="20" />Gudang</span>
      <span class="grid gap-6">
        <span id="mw-ka" data-flow-to="mw-out" class="grid h-16 w-20 place-content-center justify-items-center gap-1 rounded-xl border bg-card"><AapmIcon name="barn" :size="20" />Kandang A</span>
        <span id="mw-kb" data-flow-to="mw-out" class="grid h-16 w-20 place-content-center justify-items-center gap-1 rounded-xl border bg-card"><AapmIcon name="barn" :size="20" />Kandang B</span>
      </span>
      <span id="mw-out" class="grid h-16 w-20 place-content-center justify-items-center gap-1 rounded-xl border bg-card"><AapmIcon name="eggTray" :size="20" />Telur</span>
    </div>
  </WordCard>
  <WordCard id="motion-path" @play="travel(truck!, route!)">
    <svg viewBox="0 0 280 150" class="w-full max-w-80 overflow-visible" role="img" aria-label="Truk dari farm ke gudang">
      <path ref="route" d="M20 125C75 125 60 45 120 45S165 100 205 100S225 40 262 40" fill="none" class="stroke-input" stroke-width="2.5" stroke-dasharray="5 6" stroke-linecap="round" />
      <circle cx="20" cy="125" r="6" class="fill-(--chart-1)" /><circle cx="262" cy="40" r="6" class="fill-(--chart-5)" />
      <g ref="truck"><g transform="translate(-14 -9)"><rect width="18" height="14" rx="2.5" class="fill-primary" /><path d="M19.500 4H24.500L28 8.500V14H19.500Z" class="fill-(--chart-5)" /><circle cx="6" cy="15" r="3" class="fill-foreground" /><circle cx="22" cy="15" r="3" class="fill-foreground" /></g></g>
    </svg>
  </WordCard>
  <WordCard id="line-draw" @play="drawLines(drawing!)">
    <svg ref="drawing" viewBox="0 0 200 130" class="w-full max-w-64 text-primary" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Gambar garis kandang">
      <path d="M10 118H190" /><path d="M36 118V62L78 30L120 62V118" /><path d="M28 68L78 28L128 68" /><path d="M66 118V88H90V118" /><path d="M120 76H168V118" /><path d="M132 90H142V100H132ZM150 90H160V100H150Z" /><path d="M78 50V62M72 56H84" /><circle cx="164" cy="30" r="12" />
    </svg>
  </WordCard>
  <WordCard id="timeline" @play="scene">
    <div ref="stage" class="relative grid w-56 gap-2">
      <div class="flex justify-center gap-1 text-(--warning-fill)">
        <span v-for="n in 5" :key="n" data-part="egg"><MorphIcon name="shape:egg" :size="34" /></span>
      </div>
      <div data-part="tray" class="h-4 rounded-md bg-primary" />
      <p data-part="label" class="text-center text-sm font-medium">
        1 tray, 30 butir
      </p>
      <span data-part="stamp" class="justify-self-center -rotate-8 rounded-md border-2 border-current px-2 text-sm font-bold text-success">Grade A</span>
    </div>
  </WordCard>
  <WordCard id="scroll-progress" hint="Gulir isinya">
    <div class="w-full max-w-64 overflow-clip rounded-xl border">
      <div class="h-1 bg-muted">
        <div ref="line" class="h-full bg-primary" />
      </div>
      <div ref="paper" data-lenis-prevent tabindex="0" aria-label="Contoh dokumen" class="grid h-40 gap-3 overflow-y-auto p-4">
        <span v-for="n in 16" :key="n" class="h-3 rounded bg-muted" :class="n % 5 ? 'w-full' : 'w-1/2'" />
      </div>
    </div>
  </WordCard>
  <WordCard id="parallax-layers" hint="Gulir isinya">
    <div ref="scenery" data-lenis-prevent tabindex="0" aria-label="Contoh parallax" class="relative h-44 w-full max-w-72 overflow-y-auto rounded-xl border">
      <div class="h-6" />
      <div ref="depth" class="relative h-40 overflow-clip bg-success-soft">
        <span data-depth="0.2" class="absolute -start-6 top-14 h-40 w-52 rounded-full bg-(--aapm-green-400)/50" />
        <span data-depth="0.55" class="absolute -end-8 top-20 h-40 w-56 rounded-full bg-(--aapm-green-500)/60" />
        <span data-depth="1" class="absolute inset-x-0 top-10 grid place-items-center"><ErpIllustration name="farm-monitoring" class="h-24" /></span>
      </div>
      <div class="h-40" />
    </div>
  </WordCard>
  <WordCard id="marquee-ticker" hint="Berhenti saat disentuh">
    <div class="mw-marquee w-full min-w-0" style="--mw-loop: 22s">
      <div>
        <ul v-for="copy in 2" :key="copy" class="flex gap-3 pe-3" :aria-hidden="copy === 2">
          <li v-for="[t, p] in [['Telur ayam', '28.500'], ['Jagung', '5.950'], ['Dedak', '4.200'], ['Bungkil kedelai', '9.100']]" :key="t" class="flex gap-2 rounded-lg border px-3 py-2 text-sm whitespace-nowrap">
            {{ t }} <span class="numeric font-semibold">Rp {{ p }}</span>
          </li>
        </ul>
      </div>
    </div>
  </WordCard>
  <WordCard id="ribbon" @play="hurry">
    <div class="absolute inset-0 isolate bg-(--auth-ground)">
      <AuthRibbon :busy="busy" @state="ribbon = $event" />
    </div>
    <p class="relative rounded-lg border bg-card px-4 py-2 text-sm font-medium shadow-(--elevation-float)">
      {{ ribbon === 'none' ? 'Tanpa WebGL latarnya polos' : busy ? 'Memeriksa…' : 'AAPM' }}
    </p>
  </WordCard>
  <WordCard id="reduced" hint="Dari pengaturan perangkat">
    <div class="grid justify-items-center gap-2 text-center text-sm">
      <MorphIcon :name="calm ? 'check' : 'play'" :size="36" class="text-primary" />
      <p class="font-medium">
        {{ calm ? 'Gerak sedang dikurangi' : 'Gerak penuh' }}
      </p>
      <p class="max-w-60 text-muted-foreground">
        Semua kata di halaman ini mengikuti pengaturan aksesibilitas perangkat Anda.
      </p>
    </div>
  </WordCard>
  <WordsAlurMore />
  <SetWayfinding />
</template>
