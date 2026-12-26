<script setup lang="ts">
import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import { illustrations } from '@/components/aapm/kit/illustrations'
import WaitRing from '@/components/aapm/kit/WaitRing.vue'
import { useWord } from '@/components/aapm/motion/words'
import { ambientFrom, dotGrid, envFrame, printReceipt, scrim, setTone, spotOn, stamp } from '@/components/aapm/motion/words/backdrop'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import WordCard from './word-card.vue'

/* Tone shift: the banner takes the colour of the module that was chosen */
const MODULES = [
  { id: 'produksi', name: 'Produksi', tone: '--chart-1', line: 'HDP 91,4% dari 27.450 ekor' },
  { id: 'pakan', name: 'Pakan', tone: '--chart-5', line: 'Stok 18.600 kg, cukup 6 hari' },
  { id: 'gudang', name: 'Gudang', tone: '--chart-2', line: '1.240 tray siap kirim' },
  { id: 'keuangan', name: 'Keuangan', tone: '--chart-4', line: 'Piutang Rp 48.250.000' },
] as const
const chosen = shallowRef<(typeof MODULES)[number]>(MODULES[0])
const banner = useTemplateRef<HTMLElement>('banner')
watch([banner, chosen], ([el, m]) => el && void setTone(el, m.tone), { flush: 'post', immediate: true })

/* Dot grid */
const dots = useTemplateRef<HTMLElement>('dots')
useWord(dots, dotGrid)

/* Spot focus: the invoice that was just saved is the one thing left in the light */
const invoices = shallowRef([
  { no: '0411', buyer: 'UD Telur Jaya', total: 'Rp 2.840.000' },
  { no: '0410', buyer: 'Toko Sumber Rejeki', total: 'Rp 960.000' },
])
const BUYERS = ['CV Mitra Pangan', 'Warung Bu Sari', 'PT Sinar Unggas']
const TOTALS = ['Rp 1.250.000', 'Rp 3.475.000', 'Rp 615.000']
const invoiceList = useTemplateRef<HTMLElement>('invoiceList')
let unspot: (() => void) | undefined
async function saveInvoice() {
  const next = Number(invoices.value[0]!.no) + 1
  invoices.value = [{ no: String(next).padStart(4, '0'), buyer: BUYERS[next % 3]!, total: TOTALS[next % 3]! }, ...invoices.value].slice(0, 3)
  await nextTick()
  const row = invoiceList.value?.firstElementChild
  if (row)
    unspot = spotOn(row, { label: `Faktur ${invoices.value[0]!.no} dibuat` })
}

/* Scrim: the card is veiled while its save is on the way. The server here is a timer, and says so. */
const coop = useTemplateRef<HTMLElement>('coop')
const heat = shallowRef('27,5')
const savedAt = shallowRef('')
let server = 0
function saveHeat() {
  const el = coop.value!
  scrim(el, true)
  savedAt.value = ''
  server = window.setTimeout(() => {
    scrim(el, false)
    savedAt.value = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
  }, 1400)
}

/* Ambient: the panel takes the colour of the picture in it */
const PICTURES = [
  { id: 'produksi', name: 'Produksi telur', line: 'Kandang B, 27.450 ekor' },
  { id: 'pakan', name: 'Pakan', line: 'Gudang pakan, 18.600 kg' },
  { id: 'keuangan', name: 'Keuangan', line: 'Kas hari ini Rp 12.480.000' },
] as const
const picture = shallowRef<(typeof PICTURES)[number]>(PICTURES[0])
const photo = useTemplateRef<HTMLImageElement>('photo')
const panel = useTemplateRef<HTMLElement>('panel')
watch([photo, panel], ([img, surface], _, onCleanup) => {
  if (img && surface)
    onCleanup(ambientFrom(img, surface, { share: 22 }))
}, { flush: 'post', immediate: true })

/* Stamp and receipt play once per take: the element is new each time, as after a real save */
const mark = useTemplateRef<HTMLElement>('mark')
watch(mark, el => el && stamp(el), { flush: 'post' })
const slip = useTemplateRef<HTMLElement>('slip')
watch(slip, el => el && printReceipt(el), { flush: 'post' })

/* Focus dim */
const COOPS = [
  { name: 'Kandang A', hdp: '92,1%', birds: '9.200 ekor' },
  { name: 'Kandang B', hdp: '91,4%', birds: '9.150 ekor' },
  { name: 'Kandang C', hdp: '88,7%', birds: '9.100 ekor' },
]

/* Sheen: the band is set off by the choice, not by the state. A card that is already chosen on load stays still. */
const TERMS = [
  { id: 'transfer', name: 'Transfer bank', line: 'Lunas hari ini' },
  { id: 'tunai', name: 'Tunai', line: 'Dibayar saat kirim' },
  { id: 'tempo', name: 'Tempo 14 hari', line: 'Jatuh tempo 9 Januari' },
]
const term = shallowRef('transfer')
const justChosen = shallowRef('')

/* Environment frame */
const trial = shallowRef(false)
let unframe: (() => void) | undefined
function toggleTrial() {
  trial.value = !trial.value
  unframe?.()
  unframe = trial.value ? envFrame('Mode uji coba') : undefined
}

onBeforeUnmount(() => {
  clearTimeout(server)
  unspot?.()
  unframe?.()
  if (coop.value)
    scrim(coop.value, false)
})
</script>

<template>
  <WordCard id="tone-shift" hint="Pilih modulnya">
    <div class="grid w-full max-w-72 gap-3">
      <div ref="banner" class="mw-tone grid gap-0.5 overflow-clip rounded-xl border px-4 py-3">
        <p class="font-display text-lg font-semibold">
          {{ chosen.name }}
        </p>
        <p class="numeric text-sm">
          {{ chosen.line }}
        </p>
      </div>
      <div class="flex flex-wrap gap-1.5" role="group" aria-label="Modul">
        <Button v-for="m in MODULES" :key="m.id" size="sm" :variant="m.id === chosen.id ? 'secondary' : 'outline'" :aria-pressed="m.id === chosen.id" @click="chosen = m">
          {{ m.name }}
        </Button>
      </div>
    </div>
  </WordCard>

  <WordCard id="dot-grid" hint="Gerakkan penunjuk">
    <div ref="dots" class="mw-dots absolute inset-0 grid place-items-center p-5">
      <div class="grid justify-items-center gap-2 rounded-xl border bg-card px-5 py-4 text-center">
        <AapmIcon name="eggTray" :size="28" class="text-muted-foreground" />
        <p class="text-sm font-medium">
          Belum ada panen hari ini
        </p>
        <Button size="sm" variant="outline">
          Catat panen
        </Button>
      </div>
    </div>
  </WordCard>

  <WordCard id="spot-focus" hint="Simpan fakturnya">
    <div class="grid w-full max-w-72 gap-3">
      <ul ref="invoiceList" class="grid gap-1.5 text-sm">
        <li v-for="invoice in invoices" :key="invoice.no" class="flex items-center justify-between gap-3 rounded-lg border bg-card px-3 py-2">
          <span class="min-w-0">
            <span class="numeric block font-medium">Faktur {{ invoice.no }}</span>
            <span class="block truncate text-muted-foreground">{{ invoice.buyer }}</span>
          </span>
          <span class="numeric shrink-0">{{ invoice.total }}</span>
        </li>
      </ul>
      <Button size="sm" class="justify-self-start" @click="saveInvoice">
        <AapmIcon name="save" :size="16" />Simpan faktur baru
      </Button>
    </div>
  </WordCard>

  <WordCard id="scrim" hint="Tekan Simpan">
    <div class="grid w-full max-w-64 gap-2">
      <div ref="coop" class="mw-scrim rounded-xl border bg-card p-4" aria-label="Suhu kandang B" role="group">
        <div class="grid gap-3">
          <div class="grid gap-1.5">
            <Label for="latar-suhu">Suhu kandang B (°C)</Label>
            <Input id="latar-suhu" v-model="heat" inputmode="decimal" class="numeric" />
          </div>
          <Button id="latar-simpan-suhu" size="sm" class="justify-self-start" @click="saveHeat">
            Simpan
          </Button>
        </div>
        <span data-mw-scrim-mark role="img" aria-label="Sedang menyimpan"><WaitRing class="size-10" /></span>
      </div>
      <p role="status" class="min-h-5 text-sm text-muted-foreground">
        {{ savedAt ? `Tersimpan ${savedAt}. Server contoh, 1,4 detik.` : '' }}
      </p>
    </div>
  </WordCard>

  <WordCard id="ambient" hint="Ganti gambarnya">
    <div class="grid w-full max-w-72 gap-3">
      <div ref="panel" class="mw-ambient flex items-center gap-3 overflow-clip rounded-xl border p-3">
        <img ref="photo" :src="illustrations[picture.id]" :alt="`Ilustrasi ${picture.name.toLowerCase()}`" width="96" height="72" class="h-18 w-24 shrink-0 rounded-lg object-cover">
        <div class="min-w-0">
          <p class="font-medium">
            {{ picture.name }}
          </p>
          <p class="numeric text-sm">
            {{ picture.line }}
          </p>
        </div>
      </div>
      <div class="flex flex-wrap gap-1.5" role="group" aria-label="Gambar">
        <Button v-for="p in PICTURES" :key="p.id" size="sm" :variant="p.id === picture.id ? 'secondary' : 'outline'" :aria-pressed="p.id === picture.id" @click="picture = p">
          {{ p.name }}
        </Button>
      </div>
    </div>
  </WordCard>

  <WordCard id="stamp" v-slot="{ take }">
    <div class="relative w-full max-w-64 rounded-xl border bg-card p-4 text-sm">
      <p class="numeric font-medium">
        Faktur 0412
      </p>
      <p class="text-muted-foreground">
        CV Mitra Pangan
      </p>
      <p class="numeric mt-3 font-display text-xl font-semibold">
        Rp 1.250.000
      </p>
      <p role="status" class="absolute end-4 bottom-4">
        <span :key="take" ref="mark" class="mw-stamp text-base">Lunas</span>
      </p>
    </div>
  </WordCard>

  <WordCard id="receipt" v-slot="{ take }">
    <div class="grid justify-items-center">
      <div class="relative z-1 h-2.5 w-52 rounded-full bg-foreground/85" aria-hidden="true" />
      <div :key="take" ref="slip" class="mw-receipt -mt-1 grid w-44 gap-1 px-3 pt-4 text-xs" role="status">
        <p class="text-center font-semibold">
          Penjualan telur
        </p>
        <p class="flex justify-between gap-2">
          <span>120 tray</span><span>Rp 1.200.000</span>
        </p>
        <p class="flex justify-between gap-2">
          <span>Ongkos kirim</span><span>Rp 50.000</span>
        </p>
        <p class="flex justify-between gap-2 border-t border-dashed pt-1 font-semibold">
          <span>Total</span><span>Rp 1.250.000</span>
        </p>
        <p class="pb-2 text-center text-muted-foreground">
          Tersimpan 14.32
        </p>
      </div>
    </div>
  </WordCard>

  <WordCard id="focus-dim" hint="Tunjuk atau tekan Tab">
    <ul class="mw-focus-dim grid w-full max-w-72 grid-cols-3 gap-2" aria-label="Kandang">
      <li v-for="c in COOPS" :key="c.name">
        <button type="button" class="grid w-full gap-0.5 rounded-lg border bg-card px-2 py-3 text-center aapm-focus">
          <span class="text-xs text-muted-foreground">{{ c.name }}</span>
          <span class="numeric font-display text-lg font-semibold">{{ c.hdp }}</span>
          <span class="numeric text-xs text-muted-foreground">{{ c.birds }}</span>
        </button>
      </li>
    </ul>
  </WordCard>

  <WordCard id="sheen" hint="Pilih cara bayar">
    <fieldset class="grid w-full max-w-72 gap-2">
      <legend class="sr-only">
        Cara bayar
      </legend>
      <label
        v-for="t in TERMS" :key="t.id" class="mw-sheen flex cursor-pointer items-center justify-between gap-3 rounded-lg border bg-card px-3 py-2 text-sm has-checked:border-primary has-focus-visible:ring-2 has-focus-visible:ring-ring"
        :data-mw-on="justChosen === t.id ? '' : undefined"
      >
        <span>
          <input v-model="term" type="radio" name="latar-cara-bayar" :value="t.id" class="sr-only" @change="justChosen = t.id">
          <span class="block font-medium">{{ t.name }}</span>
          <span class="block text-muted-foreground">{{ t.line }}</span>
        </span>
        <AapmIcon name="success" :size="18" class="shrink-0 text-primary" :class="term === t.id ? '' : 'invisible'" />
      </label>
    </fieldset>
  </WordCard>

  <WordCard id="env-frame" hint="Nyalakan modenya">
    <div class="grid max-w-64 justify-items-center gap-3 text-center">
      <Button :variant="trial ? 'secondary' : 'outline'" :aria-pressed="trial" @click="toggleTrial">
        <AapmIcon name="flag" :size="16" />Mode uji coba
      </Button>
      <p class="text-sm text-pretty text-muted-foreground">
        Selama menyala, bingkai mengelilingi layar dan data yang disimpan tidak masuk laporan.
      </p>
    </div>
  </WordCard>
</template>
