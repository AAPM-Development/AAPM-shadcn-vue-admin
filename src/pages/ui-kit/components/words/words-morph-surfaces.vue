<script setup lang="ts">
import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import WaitRing from '@/components/aapm/kit/WaitRing.vue'
import { useWord } from '@/components/aapm/motion/words'
import { closeTo, confirmInline, expandSearch, fadeThrough, flipCard, islandTo, openFrom, readMore, slidePanes, speedDial, swapIcon } from '@/components/aapm/motion/words/surfaces'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

import WordCard from './word-card.vue'

type Part = { $el: HTMLElement } | null

/* Island: idle, uploading, done, and back. Each step is a real change of content */
const pill = useTemplateRef<HTMLElement>('pill')
const sync = shallowRef<'idle' | 'busy' | 'done'>('idle')
let syncing: ReturnType<typeof setTimeout>[] = []
function say(next: typeof sync.value) {
  if (!pill.value)
    return
  void islandTo(pill.value, () => {
    sync.value = next
    return nextTick()
  })
}
function upload() {
  syncing.forEach(clearTimeout)
  say('busy')
  syncing = [setTimeout(say, 2200, 'done'), setTimeout(say, 4200, 'idle')]
}
onBeforeUnmount(() => syncing.forEach(clearTimeout))

/* Speed dial */
const RECORDS = [['eggTray', 'Catat panen'], ['feed', 'Catat pakan'], ['clipboardList', 'Catat kematian']] as const
const dial = useTemplateRef<HTMLElement>('dial')
const picked = shallowRef('')
useWord(dial, speedDial)

/* Search that opens out of its button */
const INVOICES = [['INV-0412', 'UD Sumber Telur', 'Rp 1.250.000'], ['INV-0413', 'Toko Berkah Jaya', 'Rp 3.480.000'], ['INV-0414', 'CV Pangan Makmur', 'Rp 860.000']] as const
const finder = useTemplateRef<Part>('finder')
const finderField = useTemplateRef<HTMLElement>('finderField')
const query = shallowRef('')
const invoices = computed(() => INVOICES.filter(row => row.join(' ').toLowerCase().includes(query.value.trim().toLowerCase())))
useWord(computed(() => finder.value?.$el), el => expandSearch(el, finderField.value!))

/* Flip card */
const coop = useTemplateRef<HTMLElement>('coop')
useWord(coop, flipCard)

/* Confirm in place: the draft is gone only after Ya */
const remover = useTemplateRef<Part>('remover')
const removed = shallowRef(false)
let restoring: ReturnType<typeof setTimeout> | undefined
useWord(computed(() => remover.value?.$el), el => confirmInline(el, () => {
  removed.value = true
  restoring = setTimeout(() => (removed.value = false), 2600)
}))
onBeforeUnmount(() => clearTimeout(restoring))

/* Fade through: a list and its empty state share nothing */
const stock = useTemplateRef<HTMLElement>('stock')
const empty = shallowRef(false)
function turnStock(take: number) {
  if (take < 2 || !stock.value)
    return
  void fadeThrough(stock.value, () => {
    empty.value = !empty.value
    return nextTick()
  })
}

/* Swap icon: three switches whose two icons are different drawings */
const dark = shallowRef(false)
const starred = shallowRef(false)
const masked = shallowRef(false)
const press = (event: MouseEvent) => swapIcon(event.currentTarget as HTMLElement)

/* Read more */
const note = useTemplateRef<HTMLElement>('note')
const noteButton = useTemplateRef<Part>('noteButton')
useWord(note, el => readMore(el, noteButton.value!.$el))

/* Panes with a direction: the template's own tabs, only watched */
const panes = useTemplateRef<HTMLElement>('panes')
useWord(panes, slidePanes)

/* A dialog out of its button */
const target = useTemplateRef<HTMLDialogElement>('target')
const targetButton = useTemplateRef<Part>('targetButton')
const hdp = shallowRef('92')
const saved = shallowRef('92')
function openTarget() {
  hdp.value = saved.value
  void openFrom(target.value!, targetButton.value!.$el)
}
function saveTarget() {
  saved.value = hdp.value || saved.value
  void closeTo(target.value!)
}
</script>

<template>
  <WordCard id="island" @play="upload">
    <div class="grid justify-items-center gap-4">
      <div ref="pill" class="mw-island" role="status">
        <span v-if="sync === 'idle'" class="inline-flex items-center gap-2"><AapmIcon name="cloudUpload" :size="16" />Tersimpan</span>
        <span v-else-if="sync === 'busy'" class="inline-flex items-center gap-2"><WaitRing kind="pure" class="size-4" />Mengunggah 3 berkas</span>
        <span v-else class="inline-flex items-center gap-2"><AapmIcon name="approve" :size="16" />Selesai</span>
      </div>
      <p class="text-sm text-muted-foreground">
        Foto timbang kandang A3
      </p>
    </div>
  </WordCard>

  <WordCard id="fab-menu" hint="Tekan tombol tambah">
    <div class="relative h-44 w-full max-w-64 rounded-xl border bg-background p-3">
      <p class="text-sm font-medium">
        Kandang A3
      </p>
      <p role="status" class="mt-1 min-h-5 text-sm text-muted-foreground">
        {{ picked ? `${picked} dibuka.` : 'Belum ada catatan hari ini.' }}
      </p>
      <div ref="dial" class="mw-fab-menu absolute end-3 bottom-3">
        <ul data-mw-dial-list>
          <li v-for="[icon, text] in RECORDS" :key="text">
            <button type="button" data-mw-dial-item class="flex h-9 items-center gap-2 rounded-full border bg-card ps-3 pe-3.5 text-sm font-medium shadow-(--elevation-pop) aapm-focus aapm-press" @click="picked = text">
              <AapmIcon :name="icon" :size="16" class="text-muted-foreground" />{{ text }}
            </button>
          </li>
        </ul>
        <button type="button" data-mw-dial aria-label="Catatan baru" class="grid size-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-(--elevation-pop) aapm-focus aapm-press">
          <AapmIcon name="add" :size="22" />
        </button>
      </div>
    </div>
  </WordCard>

  <WordCard id="search-expand" hint="Tekan ikon cari">
    <div class="w-full max-w-64 rounded-xl border bg-card">
      <div class="flex items-center justify-between gap-2 border-b p-2 ps-3">
        <p class="text-sm font-medium">
          Faktur
        </p>
        <div class="mw-search-expand" style="--mw-search-width: 14.5rem">
          <Button ref="finder" variant="ghost" size="icon-sm" aria-label="Cari faktur">
            <AapmIcon name="search" :size="16" />
          </Button>
          <div ref="finderField" data-mw-search-field hidden class="flex items-center gap-1 rounded-md bg-card">
            <Input v-model="query" type="search" placeholder="Nomor atau pembeli" aria-label="Cari faktur" class="h-8 min-w-0 flex-1" />
            <Button variant="ghost" size="icon-sm" data-mw-search-close aria-label="Tutup pencarian">
              <AapmIcon name="reject" :size="16" />
            </Button>
          </div>
        </div>
      </div>
      <ul class="min-h-27 divide-y text-sm" aria-label="Faktur">
        <li v-for="[number, buyer, total] in invoices" :key="number" class="flex items-center justify-between gap-2 px-3 py-2">
          <span class="min-w-0 truncate">{{ number }} <span class="text-muted-foreground">{{ buyer }}</span></span>
          <span class="numeric shrink-0">{{ total }}</span>
        </li>
        <li v-if="!invoices.length" class="px-3 py-2 text-muted-foreground">
          Tidak ada faktur yang cocok.
        </li>
      </ul>
    </div>
  </WordCard>

  <WordCard id="flip-card" hint="Tekan tombol di kartu">
    <div ref="coop" class="mw-flip w-full max-w-60">
      <div data-mw-face="front" class="grid content-start gap-3 rounded-xl border bg-card p-4">
        <div>
          <p class="text-sm text-muted-foreground">
            Kandang A3
          </p>
          <p class="numeric font-display text-3xl font-semibold">
            91,4%
          </p>
          <p class="text-sm text-muted-foreground">
            HDP hari ini, <span class="numeric">12.480</span> ekor
          </p>
        </div>
        <Button variant="outline" size="sm" data-mw-flip class="justify-self-start">
          Lihat rincian
        </Button>
      </div>
      <div data-mw-face="back" class="grid content-start gap-3 rounded-xl border bg-card p-4">
        <dl class="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-sm">
          <dt class="text-muted-foreground">
            Telur
          </dt>
          <dd class="numeric text-end">
            11.406 butir
          </dd>
          <dt class="text-muted-foreground">
            Pakan
          </dt>
          <dd class="numeric text-end">
            1.420 kg
          </dd>
          <dt class="text-muted-foreground">
            Kematian
          </dt>
          <dd class="numeric text-end">
            3 ekor
          </dd>
        </dl>
        <Button variant="outline" size="sm" data-mw-flip class="justify-self-start">
          <AapmIcon name="back" :size="14" />Kembali
        </Button>
      </div>
    </div>
  </WordCard>

  <WordCard id="confirm-inline" hint="Tekan Hapus">
    <div class="grid w-full max-w-64 gap-3">
      <div>
        <p class="text-sm font-medium">
          Draf faktur INV-0415
        </p>
        <p class="text-sm text-muted-foreground">
          UD Sumber Telur, <span class="numeric">Rp 1.250.000</span>
        </p>
      </div>
      <div class="flex min-h-9 items-center">
        <Button ref="remover" variant="outline" size="sm" :disabled="removed">
          <AapmIcon name="delete" :size="14" />Hapus
        </Button>
      </div>
      <p role="status" class="min-h-5 text-sm text-muted-foreground">
        {{ removed ? 'Draf dihapus.' : '' }}
      </p>
    </div>
  </WordCard>

  <WordCard id="fade-through" @play="turnStock">
    <div class="grid w-full max-w-64 gap-2">
      <div ref="stock" class="rounded-xl border bg-card">
        <ul v-if="!empty" class="divide-y text-sm" aria-label="Panen hari ini">
          <li v-for="[coopName, eggs] in [['Kandang A1', '10.920'], ['Kandang A2', '11.154'], ['Kandang A3', '11.406']]" :key="coopName" class="flex justify-between gap-2 px-3 py-2">
            <span>{{ coopName }}</span><span class="numeric">{{ eggs }} butir</span>
          </li>
        </ul>
        <div v-else class="grid justify-items-center gap-1 px-3 py-4 text-center text-sm">
          <AapmIcon name="eggTray" :size="24" class="text-muted-foreground" />
          <p class="font-medium">
            Belum ada panen
          </p>
          <p class="text-muted-foreground">
            Panen sore dicatat setelah pukul 15.00.
          </p>
        </div>
      </div>
      <p class="text-xs text-muted-foreground">
        Diperbarui pukul <span class="numeric">08.40</span>
      </p>
    </div>
  </WordCard>

  <WordCard id="swap-icon" hint="Tekan tiap tombol">
    <div class="grid w-full max-w-64 gap-3">
      <div class="flex items-center justify-between gap-2 rounded-xl border bg-card p-3">
        <div class="min-w-0">
          <p class="text-sm font-medium">
            Saldo kas kecil
          </p>
          <p class="numeric text-sm text-muted-foreground">
            {{ masked ? 'Rp •••••••' : 'Rp 4.750.000' }}
          </p>
        </div>
        <div class="flex shrink-0 gap-1">
          <Button variant="ghost" size="icon-sm" aria-label="Sembunyikan nominal" :aria-pressed="masked" @click="masked = press($event)">
            <span class="mw-swap-icon" :data-mw-on="masked || undefined"><AapmIcon name="view" :size="18" /><AapmIcon name="hide" :size="18" /></span>
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Tandai penting" :aria-pressed="starred" @click="starred = press($event)">
            <span class="mw-swap-icon" :data-mw-on="starred || undefined"><AapmIcon name="star" :size="18" /><AapmIcon name="star" :size="18" class="fill-current text-(--warning-fill)" /></span>
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Tampilan malam" :aria-pressed="dark" @click="dark = press($event)">
            <span class="mw-swap-icon" :data-mw-on="dark || undefined"><AapmIcon name="themeLight" :size="18" /><AapmIcon name="themeDark" :size="18" /></span>
          </Button>
        </div>
      </div>
      <p role="status" class="min-h-5 text-sm text-muted-foreground">
        {{ [masked && 'Nominal disembunyikan', starred && 'Ditandai penting', dark && 'Tampilan malam'].filter(Boolean).join(', ') }}
      </p>
    </div>
  </WordCard>

  <WordCard id="read-more" hint="Tekan Selengkapnya">
    <div class="grid w-full max-w-64 justify-items-start gap-1.5 self-start text-sm">
      <p ref="note" class="mw-read-more leading-5">
        Suhu kandang A3 naik sampai 31 derajat sejak pukul 11.00 karena dua kipas di sisi timur mati. Ayam mulai terengah dan minum lebih banyak, pakan siang tersisa sekitar 40 kg. Teknisi sudah mengganti sekring dan kipas menyala lagi pukul 13.20.
      </p>
      <Button ref="noteButton" variant="link" size="sm" class="h-7 px-0">
        Selengkapnya
      </Button>
      <p class="text-xs text-muted-foreground">
        Dicatat Rina, 14 Desember
      </p>
    </div>
  </WordCard>

  <WordCard id="tabs-slide" hint="Pilih tab lain">
    <Tabs default-value="produksi" class="w-full max-w-64 gap-3 self-start">
      <TabsList class="w-full">
        <TabsTrigger value="produksi">
          Produksi
        </TabsTrigger>
        <TabsTrigger value="pakan">
          Pakan
        </TabsTrigger>
        <TabsTrigger value="sehat">
          Kesehatan
        </TabsTrigger>
      </TabsList>
      <div ref="panes" class="text-sm">
        <TabsContent value="produksi" class="grid gap-1">
          <p class="numeric font-display text-2xl font-semibold">
            33.480 butir
          </p>
          <p class="text-muted-foreground">
            HDP rata-rata <span class="numeric">90,7%</span> dari tiga kandang.
          </p>
        </TabsContent>
        <TabsContent value="pakan" class="grid gap-1">
          <p class="numeric font-display text-2xl font-semibold">
            4.215 kg
          </p>
          <p class="text-muted-foreground">
            Sisa stok jagung cukup untuk <span class="numeric">9</span> hari.
          </p>
        </TabsContent>
        <TabsContent value="sehat" class="grid gap-1">
          <p class="numeric font-display text-2xl font-semibold">
            7 ekor
          </p>
          <p class="text-muted-foreground">
            Kematian hari ini. Vaksin ND dijadwalkan Kamis.
          </p>
        </TabsContent>
      </div>
    </Tabs>
  </WordCard>

  <WordCard id="dialog-origin" hint="Tekan tombolnya">
    <div class="grid justify-items-center gap-3">
      <p class="text-sm text-muted-foreground">
        Target HDP kandang A3: <span class="numeric font-medium text-foreground">{{ saved }}%</span>
      </p>
      <Button ref="targetButton" variant="outline" @click="openTarget">
        <AapmIcon name="edit" :size="16" />Ubah target
      </Button>
      <dialog ref="target" class="mw-dialog-origin" aria-labelledby="judul-target-hdp" style="--mw-dialog-width: 22rem">
        <form class="grid gap-4" @submit.prevent="saveTarget">
          <div class="grid gap-1">
            <h4 id="judul-target-hdp" class="text-lg font-semibold">
              Ubah target HDP
            </h4>
            <p class="text-sm text-muted-foreground">
              Berlaku untuk kandang A3 mulai besok.
            </p>
          </div>
          <label class="grid gap-1.5 text-sm font-medium">
            Target dalam persen
            <Input v-model="hdp" type="number" inputmode="decimal" min="50" max="100" required class="numeric" />
          </label>
          <div class="flex justify-end gap-2">
            <Button type="button" variant="outline" data-mw-close>
              Batal
            </Button>
            <Button type="submit">
              Simpan
            </Button>
          </div>
        </form>
      </dialog>
    </div>
  </WordCard>
</template>
