<script setup lang="ts">
import { useWord } from '@/components/aapm/motion/words'
import { autosave, firstError, inlineEdit, revealFields, unsavedBar, uploadRow, wizard } from '@/components/aapm/motion/words/forms'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

import WordCard from './word-card.vue'

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

const coop = useTemplateRef<HTMLElement>('coop')
useWord(coop, el => inlineEdit(el, async (value) => {
  await wait(500)
  if (value.length < 3)
    throw new Error('Nama kandang minimal tiga huruf')
}, { label: 'Nama kandang', attributes: { required: '', maxlength: '24' } }))

const other = useTemplateRef<HTMLElement>('other')
useWord(other, el => revealFields(el.querySelector('input')!, el.querySelector<HTMLElement>('[data-region]')!))

/* Three uploads: one is quick, one is slow, one is refused the first time */
const files = useTemplateRef<HTMLElement[]>('files')
const FILES = [['surat-jalan-0412.pdf', 900], ['foto-kandang-b.jpg', 2100], ['timbangan.xlsx', 1300]] as const
let uploads: ReturnType<typeof uploadRow>[] = []
let clocks: ReturnType<typeof setInterval>[] = []
function send(i: number, breaks: boolean) {
  const began = performance.now()
  const clock = setInterval(() => {
    const share = (performance.now() - began) / FILES[i]![1]
    if (breaks && share > 0.6) {
      clearInterval(clock)
      uploads[i]!.fail('Koneksi terputus.')
      return
    }
    uploads[i]!.progress(share)
    if (share >= 1) {
      clearInterval(clock)
      uploads[i]!.done()
    }
  }, 120)
  clocks.push(clock)
}
function clearUploads() {
  clocks.forEach(clearInterval)
  clocks = []
  uploads.forEach(upload => upload.stop())
}
function upload() {
  clearUploads()
  uploads = files.value!.map((row, i) => uploadRow(row, { onRetry: () => send(i, false) }))
  FILES.forEach((_, i) => send(i, i === 2))
}
onBeforeUnmount(clearUploads)

const order = useTemplateRef<HTMLFormElement>('order')
useWord(order, el => firstError(el))
const sent = shallowRef(false)

const draft = useTemplateRef<HTMLFormElement>('draft')
let tries = 0
useWord(draft, el => autosave(el, async () => {
  await wait(700)
  if (++tries % 4 === 3)
    throw new Error('offline')
}))

const settings = useTemplateRef<HTMLFormElement>('settings')
const bar = useTemplateRef<HTMLElement>('bar')
let unsaved: ReturnType<typeof unsavedBar> | undefined
useWord(settings, el => (unsaved = unsavedBar(el, bar.value!)))

const steps = useTemplateRef<HTMLElement>('steps')
const step = shallowRef(0)
let flow: ReturnType<typeof wizard> | undefined
useWord(steps, el => (flow = wizard(el, { onChange: index => (step.value = index) })))
</script>

<template>
  <WordCard id="inline-edit" hint="Tekan namanya">
    <div class="grid w-full max-w-64 gap-1">
      <p class="text-sm text-muted-foreground">
        Kandang aktif
      </p>
      <p class="font-display text-2xl font-semibold">
        <span ref="coop">Kandang B</span>
      </p>
      <p class="numeric pt-1 text-sm text-muted-foreground">
        7.200 ekor, umur 42 pekan
      </p>
    </div>
  </WordCard>

  <WordCard id="conditional" hint="Centang pilihannya">
    <div ref="other" class="grid w-full max-w-72 content-start gap-3 self-start pt-3 text-sm">
      <label class="flex items-center gap-2.5"><input type="checkbox" class="mw-check">Kirim ke alamat lain</label>
      <div data-region class="grid gap-2">
        <Label for="mw-alamat">Alamat kirim</Label>
        <Input id="mw-alamat" default-value="Jl. Padang Rantang 12" autocomplete="off" />
      </div>
      <Button size="sm" class="justify-self-start">
        Simpan pesanan
      </Button>
    </div>
  </WordCard>

  <WordCard id="upload-row" @play="upload">
    <ul class="grid w-full max-w-72 gap-3 text-sm" aria-label="Unggahan">
      <li v-for="[name] in FILES" :key="name" ref="files" class="mw-upload">
        <span data-mw-name class="truncate">{{ name }}</span>
      </li>
    </ul>
  </WordCard>

  <WordCard id="first-error" hint="Kirim selagi kosong">
    <form ref="order" class="grid w-full max-w-72 content-start gap-3 text-sm" @submit.prevent="sent = true" @input="sent = false">
      <div data-mw-errors hidden />
      <div class="grid gap-1.5">
        <Label for="mw-pemasok">Pemasok</Label>
        <Input id="mw-pemasok" name="pemasok" required data-error="Pilih pemasoknya dulu" autocomplete="off" />
      </div>
      <div class="grid gap-1.5">
        <Label for="mw-berat-pesan">Berat (kg)</Label>
        <Input id="mw-berat-pesan" name="berat" type="number" min="1" required data-error="Isi berat lebih dari nol" class="numeric" />
      </div>
      <div class="flex items-center gap-3">
        <Button size="sm" type="submit">
          Kirim
        </Button>
        <span role="status" class="text-muted-foreground">{{ sent ? 'Pesanan terkirim' : '' }}</span>
      </div>
    </form>
  </WordCard>

  <WordCard id="autosave" hint="Ketik, lalu tunggu sebentar">
    <form ref="draft" class="grid w-full max-w-72 gap-2" @submit.prevent>
      <div class="flex items-baseline justify-between gap-2">
        <Label for="mw-draf">Catatan harian</Label><span data-mw-autosave class="text-sm">Draf</span>
      </div>
      <Textarea id="mw-draf" name="catatan" default-value="Kipas sisi utara diganti." class="min-h-24" />
    </form>
  </WordCard>

  <WordCard id="unsaved-bar" hint="Ubah satu isian">
    <div class="relative h-48 w-full max-w-80 overflow-clip rounded-xl border bg-background text-sm">
      <form ref="settings" class="grid gap-3 p-4" @submit.prevent="unsaved?.markSaved()">
        <div class="grid gap-1.5">
          <Label for="mw-jam">Batas panen dicatat</Label>
          <Input id="mw-jam" name="jam" default-value="20.00" class="numeric" autocomplete="off" />
        </div>
        <label class="flex items-center gap-2.5"><input type="checkbox" name="ingat" class="mw-check" checked>Ingatkan lewat WhatsApp</label>
      </form>
      <div ref="bar" class="mw-unsaved absolute inset-x-2 bottom-2 flex items-center justify-between gap-2 rounded-lg border bg-popover py-1.5 ps-3 pe-1.5 shadow-(--elevation-pop)">
        <span class="truncate">Belum disimpan</span>
        <span class="flex gap-1"><Button size="sm" variant="ghost" data-mw-undo>Urungkan</Button><Button size="sm" @click="unsaved?.markSaved()">Simpan</Button></span>
      </div>
    </div>
  </WordCard>

  <WordCard id="wizard" hint="Isi, lalu lanjut">
    <form ref="steps" class="mw-wizard grid w-full max-w-72 content-start gap-3 overflow-x-clip self-start px-1 text-sm" @submit.prevent>
      <ol data-mw-steps class="flex gap-4 text-muted-foreground">
        <li v-for="name in ['Flock', 'Kandang', 'Periksa']" :key="name" class="border-b-2 border-transparent pb-1 aria-[current]:border-primary aria-[current]:font-medium aria-[current]:text-foreground">
          {{ name }}
        </li>
      </ol>
      <section data-mw-step class="grid gap-2">
        <h4 class="font-medium outline-none">
          Flock baru
        </h4>
        <Label for="mw-ekor">Jumlah ekor</Label><Input id="mw-ekor" name="ekor" type="number" min="1" required default-value="7200" class="numeric" />
      </section>
      <section data-mw-step class="grid gap-2">
        <h4 class="font-medium outline-none">
          Penempatan
        </h4>
        <Label for="mw-tempat">Kandang</Label><Input id="mw-tempat" name="kandang" required autocomplete="off" />
        <p class="text-muted-foreground">
          Kandang yang kosong saat ini: C dan E.
        </p>
      </section>
      <section data-mw-step class="grid gap-1">
        <h4 class="font-medium outline-none">
          Siap disimpan
        </h4>
        <p class="text-muted-foreground">
          Semua langkah sudah terisi.
        </p>
      </section>
      <div class="flex justify-between">
        <Button type="button" size="sm" variant="ghost" :disabled="step === 0" @click="flow?.back()">
          Kembali
        </Button>
        <Button type="button" size="sm" :disabled="step === 2" @click="flow?.next()">
          Lanjut
        </Button>
      </div>
    </form>
  </WordCard>
</template>
