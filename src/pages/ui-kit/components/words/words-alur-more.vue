<script setup lang="ts">
import { raiseBar, routeProgress, scrollEdges, scrollSpy, useWord } from '@/components/aapm/motion/words'
import { Button } from '@/components/ui/button'

import WordCard from './word-card.vue'

/* Route progress: a page that takes a while, then arrives */
const line = useTemplateRef<HTMLElement>('line')
let route: ReturnType<typeof routeProgress> | undefined
useWord(line, el => (route = routeProgress(el)))
const PAGES = ['Dashboard', 'Laporan produksi', 'Stok pakan']
const at = shallowRef(0)
let arriving = 0
function travel() {
  clearTimeout(arriving)
  route?.start()
  arriving = window.setTimeout(() => {
    at.value = (at.value + 1) % PAGES.length
    route?.done()
  }, 1700)
}
onBeforeUnmount(() => clearTimeout(arriving))

/* Scroll spy */
const PARTS = [['mw-bagian-kandang', 'Kandang'], ['mw-bagian-populasi', 'Populasi'], ['mw-bagian-pakan', 'Pakan'], ['mw-bagian-catatan', 'Catatan']] as const
const contents = useTemplateRef<HTMLElement>('contents')
const paper = useTemplateRef<HTMLElement>('paper')
useWord(contents, el => scrollSpy(el, paper.value!))
function read(id: string) {
  const part = document.getElementById(id)
  if (part && paper.value)
    paper.value.scrollTo({ top: part.offsetTop - paper.value.offsetTop })
}

const chips = useTemplateRef<HTMLElement>('chips')
useWord(chips, scrollEdges)

const top = useTemplateRef<HTMLElement>('top')
const sheet = useTemplateRef<HTMLElement>('sheet')
useWord(top, el => raiseBar(el, sheet.value!))
</script>

<template>
  <WordCard id="route-progress" @play="travel">
    <div class="relative w-full max-w-72 overflow-clip rounded-xl border bg-background">
      <div ref="line" class="mw-route absolute inset-x-0 top-0" role="progressbar" aria-label="Memuat halaman" />
      <p class="border-b px-3 py-2 text-xs text-muted-foreground">
        app.aapm.co.id
      </p>
      <p class="px-3 py-6 text-center font-medium" role="status">
        {{ PAGES[at] }}
      </p>
    </div>
  </WordCard>
  <WordCard id="scroll-spy" hint="Gulir isinya">
    <div class="grid w-full max-w-80 grid-cols-[6.5rem_1fr] gap-3 text-sm">
      <nav ref="contents" class="mw-spy grid content-start" aria-label="Daftar isi">
        <a v-for="[id, name] in PARTS" :key="id" :href="`#${id}`" class="rounded-sm py-1 ps-3 text-muted-foreground aapm-focus" @click.prevent="read(id)">{{ name }}</a>
      </nav>
      <div ref="paper" class="h-40 overflow-y-auto rounded-lg border bg-background px-3" tabindex="0" role="region" aria-label="Formulir kandang">
        <section v-for="[id, name] in PARTS" :id="id" :key="id" class="py-3">
          <h4 class="font-medium">
            {{ name }}
          </h4>
          <p class="text-muted-foreground">
            Isi bagian {{ name.toLowerCase() }} di sini. Daftar isi di kiri mengikuti bagian yang sedang dibaca.
          </p>
        </section>
      </div>
    </div>
  </WordCard>
  <WordCard id="scroll-edges" hint="Gulir ke samping">
    <div ref="chips" class="mw-edges flex w-full max-w-72 gap-2 overflow-x-auto py-1" tabindex="0" role="region" aria-label="Saringan kandang">
      <span v-for="k in ['Semua', 'Kandang A', 'Kandang B', 'Kandang C', 'Kandang D', 'Pullet', 'Karantina']" :key="k" class="shrink-0 rounded-full border bg-background px-3 py-1.5 text-sm">{{ k }}</span>
    </div>
  </WordCard>
  <WordCard id="raise-bar" hint="Gulir isinya">
    <div ref="sheet" class="h-44 w-full max-w-72 overflow-y-auto rounded-xl border bg-background" tabindex="0" role="region" aria-label="Laporan harian">
      <div ref="top" class="mw-raise sticky top-0 flex items-center justify-between px-3 py-2">
        <span class="font-medium">Laporan harian</span>
        <Button size="sm" variant="outline">
          Ekspor
        </Button>
      </div>
      <p v-for="n in 8" :key="n" class="px-3 py-2 text-sm text-muted-foreground">
        Kandang {{ 'ABCDEFGH'[n - 1] }}: produksi normal, tidak ada catatan.
      </p>
    </div>
  </WordCard>
</template>
