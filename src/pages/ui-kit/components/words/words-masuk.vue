<script setup lang="ts">
import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import ErpIllustration from '@/components/aapm/kit/ErpIllustration.vue'
import Reveal from '@/components/aapm/motion/reveal.vue'
import { DURATION, flip, play, staggerDelay } from '@/components/aapm/motion/words'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from '@/components/ui/context-menu'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

import WordCard from './word-card.vue'
import WordsMasukMore from './words-masuk-more.vue'

const SetEntrances = defineAsyncComponent(() => import('./words-masuk-entrances.vue'))

const ROWS = ['Penerimaan jagung', 'Pemakaian pakan', 'Panen telur', 'Pengiriman']

const list = useTemplateRef<HTMLElement>('list')
function stagger() {
  const items = [...list.value!.children]
  items.forEach((el, i) => play(el, { opacity: [0, 1], transform: ['translateY(10px)', 'none'] }, { delay: staggerDelay(i, items.length), calm: 'in' }))
}

const rows = ref([...ROWS])
const removable = useTemplateRef<HTMLElement>('removable')
async function remove(name: string, event: Event) {
  const row = (event.currentTarget as HTMLElement).closest('li')!
  await play(row, { opacity: [1, 0], transform: ['none', 'translateX(16px)'] }, { duration: DURATION.exit, ease: 'exit', calm: 'out', fill: 'forwards' }).finished
  await flip(removable.value!, async () => {
    rows.value = rows.value.filter(r => r !== name)
    await nextTick()
  })
}
function restore() {
  if (removable.value) {
    void flip(removable.value, async () => {
      rows.value = [...ROWS]
      await nextTick()
    })
  }
}

const banner = shallowRef(false)
const loaded = shallowRef(false)
function load() {
  loaded.value = false
  setTimeout(() => (loaded.value = true), 500)
}
</script>

<template>
  <WordCard id="reveal" v-slot="{ take }">
    <Reveal :key="take" class="w-full max-w-64 rounded-xl border p-4">
      <p class="text-sm text-muted-foreground">
        Produksi hari ini
      </p>
      <p class="numeric font-display text-3xl font-semibold">
        34.145
      </p>
    </Reveal>
  </WordCard>

  <WordCard id="stagger" @play="stagger">
    <ul ref="list" class="grid w-full max-w-72 gap-1.5">
      <li v-for="r in ROWS" :key="r" class="rounded-lg border px-3 py-2 text-sm">
        {{ r }}
      </li>
    </ul>
  </WordCard>

  <WordCard id="exit" @play="restore">
    <ul ref="removable" class="grid w-full max-w-72 gap-1.5 self-start">
      <li v-for="r in rows" :key="r" class="flex items-center justify-between rounded-lg border bg-card py-1 ps-3 pe-1 text-sm">
        {{ r }}
        <Button variant="ghost" size="icon-sm" :aria-label="`Hapus ${r}`" @click="remove(r, $event)">
          <AapmIcon name="delete" :size="14" />
        </Button>
      </li>
    </ul>
  </WordCard>

  <WordCard id="popover-origin" hint="Buka menunya">
    <DropdownMenu>
      <DropdownMenuTrigger as-child>
        <Button variant="outline">
          Aksi dokumen<AapmIcon name="chevronDown" :size="14" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuItem><AapmIcon name="print" :size="16" />Cetak</DropdownMenuItem>
        <DropdownMenuItem><AapmIcon name="export" :size="16" />Ekspor Excel</DropdownMenuItem>
        <DropdownMenuItem><AapmIcon name="duplicate" :size="16" />Duplikat</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </WordCard>

  <WordCard id="accordion" hint="Buka satu pertanyaan">
    <Accordion type="single" collapsible class="w-full max-w-72 self-start">
      <AccordionItem value="a">
        <AccordionTrigger>Kapan stok dihitung?</AccordionTrigger>
        <AccordionContent>Setiap malam pukul 23.00, setelah semua transaksi hari itu masuk.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="b">
        <AccordionTrigger>Siapa yang menyetujui?</AccordionTrigger>
        <AccordionContent>Kepala gudang, lalu manajer farm.</AccordionContent>
      </AccordionItem>
    </Accordion>
  </WordCard>

  <WordCard id="bottom-sheet" hint="Buka lalu tarik turun">
    <Drawer>
      <DrawerTrigger as-child>
        <Button variant="outline">
          Pilih kandang
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Pilih kandang</DrawerTitle>
          <DrawerDescription>Tarik ke bawah untuk menutup.</DrawerDescription>
        </DrawerHeader>
        <div class="mx-auto grid w-full max-w-sm gap-2 p-4 pb-8">
          <Button v-for="k in ['Kandang A', 'Kandang B', 'Kandang C']" :key="k" variant="outline">
            {{ k }}
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  </WordCard>

  <WordCard id="drawer-slide" hint="Buka detailnya">
    <Sheet>
      <SheetTrigger as-child>
        <Button variant="outline">
          Lihat detail
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Pesanan jagung pipil</SheetTitle>
          <SheetDescription>24 ton, dikirim besok pagi.</SheetDescription>
        </SheetHeader>
      </SheetContent>
    </Sheet>
  </WordCard>

  <WordCard id="backdrop-blur" hint="Buka dialognya">
    <Dialog>
      <DialogTrigger as-child>
        <Button variant="outline">
          Tutup periode
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tutup periode November?</DialogTitle>
          <DialogDescription>Transaksi bulan itu tidak bisa diubah lagi.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose as-child>
            <Button variant="outline">
              Batal
            </Button>
          </DialogClose>
          <DialogClose as-child>
            <Button>Tutup periode</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </WordCard>

  <WordCard id="tooltip-arrow" hint="Arahkan penunjuk">
    <TooltipProvider :delay-duration="150">
      <div class="flex gap-2">
        <Tooltip v-for="[icon, label] in ([['print', 'Cetak'], ['download', 'Unduh'], ['share', 'Bagikan']] as const)" :key="label">
          <TooltipTrigger as-child>
            <Button variant="outline" size="icon" :aria-label="label">
              <AapmIcon :name="icon" :size="16" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{{ label }}</TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  </WordCard>

  <WordCard id="context-menu" hint="Klik kanan">
    <ContextMenu>
      <ContextMenuTrigger class="grid h-28 w-full max-w-72 place-items-center rounded-xl border border-dashed text-sm text-muted-foreground">
        Klik kanan di sini
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem><AapmIcon name="view" :size="16" />Lihat</ContextMenuItem>
        <ContextMenuItem><AapmIcon name="edit" :size="16" />Ubah</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  </WordCard>

  <WordCard id="alert-banner" @play="banner = !banner">
    <div class="w-full max-w-80 self-start overflow-clip rounded-xl border">
      <div class="mw-fold" :data-open="banner || undefined">
        <div>
          <p class="flex items-center gap-2 bg-warning-soft px-4 py-2.5 text-sm text-warning">
            <AapmIcon name="warning" :size="16" class="shrink-0" />Suhu kandang B di atas batas.
          </p>
        </div>
      </div>
      <p class="p-4 text-sm text-muted-foreground">
        Isi halaman bergeser turun, tidak tertutup.
      </p>
    </div>
  </WordCard>

  <WordCard id="blurred-image" @play="load">
    <div class="grid h-40 w-full max-w-72 place-items-center overflow-clip rounded-xl bg-muted">
      <div class="mw-photo grid size-full place-items-center bg-success-soft" :data-loaded="loaded || undefined">
        <ErpIllustration name="farm-monitoring" class="h-28" />
      </div>
    </div>
  </WordCard>
  <WordsMasukMore />
  <SetEntrances />
</template>
