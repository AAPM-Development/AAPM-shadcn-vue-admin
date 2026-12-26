<script setup lang="ts">
import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import { useWord } from '@/components/aapm/motion/words'
import { connection, retry, setStatus, setSync, stages, swapSkeleton, taskList, threshold } from '@/components/aapm/motion/words/progress'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

import WordCard from './word-card.vue'

/* Every demo that waits for something keeps its timers here, so leaving the page leaves nothing running. */
const timers = new Set<number>()
function later(ms: number, run: () => void) {
  const id = window.setTimeout(() => {
    timers.delete(id)
    run()
  }, ms)
  timers.add(id)
  return id
}
onBeforeUnmount(() => timers.forEach(id => clearTimeout(id)))

/* Skeleton to content: the answer of the server takes about a second here */
const skeleton = useTemplateRef<HTMLElement>('skeleton')
const summary = useTemplateRef<HTMLElement>('summary')
function load() {
  const from = skeleton.value!
  const to = summary.value!
  later(1100, () => from.isConnected && void swapSkeleton(from, to))
}

/* Sync: the saved notes of the field app go up, or do not */
const sync = useTemplateRef<HTMLElement>('sync')
let syncing = 0
onMounted(() => setSync(sync.value!, 'idle', 'Tersimpan di perangkat'))
function upload(result: 'done' | 'offline' | 'error') {
  clearTimeout(syncing)
  setSync(sync.value!, 'syncing', 'Mengirim 12 catatan')
  syncing = later(1600, () => setSync(sync.value!, result, { done: 'Terkirim 14.02', offline: 'Luring, 12 catatan menunggu', error: 'Gagal mengirim 12 catatan' }[result]))
}

/* Offline: the demo cannot pull the cable, so its probe answers for a switch */
const banner = useTemplateRef<HTMLElement>('banner')
const cut = shallowRef(false)
useWord(banner, el => connection(el, { probe: () => !cut.value, every: 600 }))
function toggleCable() {
  cut.value = !cut.value
  banner.value!.dispatchEvent(new CustomEvent('mw-check'))
}

/* Status: an invoice on its way */
const STATUS = [
  ['warning', 'Menunggu persetujuan'],
  ['info', 'Disetujui'],
  ['success', 'Lunas'],
  ['danger', 'Jatuh tempo'],
] as const
const chip = useTemplateRef<HTMLElement>('chip')
function nextStatus(take: number) {
  const [tone, label] = STATUS[(take - 1) % STATUS.length]!
  if (take > 1)
    void setStatus(chip.value!, tone, label)
}

/* Checklist: an import; every second run stumbles over a row */
const tasks = useTemplateRef<HTMLElement>('tasks')
let job: ReturnType<typeof taskList> | undefined
let jobTimers: number[] = []
function runJob(take: number) {
  jobTimers.forEach(id => clearTimeout(id))
  job?.stop()
  const list = job = taskList(tasks.value!)
  list.start(0)
  jobTimers = [
    later(800, () => {
      list.done(0)
      list.start(1)
    }),
    later(2100, () => {
      if (take % 2 === 0)
        return list.fail(1, 'Baris 318 tidak punya tanggal panen')
      list.done(1)
      list.start(2)
    }),
    later(2900, () => take % 2 && list.done(2)),
  ]
}
onBeforeUnmount(() => job?.stop())

/* Stages: upload, check, save */
const bar = useTemplateRef<HTMLElement>('bar')
const percent = shallowRef(0)
let staged: ReturnType<typeof stages> | undefined
let stageTimers: number[] = []
useWord(bar, el => (staged = stages(el)))
function runStages() {
  stageTimers.forEach(id => clearTimeout(id))
  const steps: [number, number, number][] = [[0, 0, 0], [0, 0.6, 350], [0, 1, 800], [1, 0.4, 1300], [1, 1, 2000], [2, 0.5, 2500], [2, 1, 3100]]
  stageTimers = steps.map(([index, share, at]) => later(at, () => {
    staged?.set(index, share)
    percent.value = Number(bar.value?.getAttribute('aria-valuenow') ?? 0)
  }))
}

/* Retry: the first two tries fail, the third gets through */
const panel = useTemplateRef<HTMLElement>('panel')
const loaded = shallowRef(false)
const round = shallowRef(0)
let again: ReturnType<typeof retry> | undefined
async function startRetry(take: number) {
  again?.stop()
  loaded.value = false
  round.value = take
  await nextTick()
  let tries = 0
  again = retry(panel.value!, () => new Promise((resolve, reject) => later(700, () => ++tries < 3 ? reject(new Error('timeout')) : resolve(true))), { delays: [2, 4, 8], onSuccess: () => (loaded.value = true) })
}
onBeforeUnmount(() => again?.stop())

/* Threshold: the temperature of a house through an afternoon */
const HEAT = [28.4, 29.6, 31.2, 31.6, 30.4, 29.1]
const sensor = useTemplateRef<HTMLElement>('sensor')
const heat = shallowRef(HEAT[0]!)
let heatTimers: number[] = []
function measure(value: number) {
  heat.value = value
  threshold(sensor.value!, value, { max: 30 }, { unit: '°C' })
}
onMounted(() => measure(HEAT[0]!))
function runHeat() {
  heatTimers.forEach(id => clearTimeout(id))
  heatTimers = HEAT.map((value, i) => later(i * 900, () => measure(value)))
}
</script>

<template>
  <WordCard id="skeleton-swap" v-slot="{ take }" @play="load">
    <div :key="take" class="grid w-full max-w-64 gap-3 text-sm">
      <div class="mw-skeleton-swap" aria-busy="true">
        <div ref="skeleton" aria-hidden="true" class="grid gap-2">
          <Skeleton class="h-4 w-28" />
          <Skeleton class="h-8 w-36" />
        </div>
        <div ref="summary" hidden class="grid gap-1">
          <p class="text-muted-foreground">
            Produksi kandang B
          </p>
          <p class="numeric font-display text-3xl font-semibold">
            27.450
          </p>
          <p class="numeric text-muted-foreground">
            HDP 91,5%, naik 0,8 dari kemarin
          </p>
        </div>
      </div>
      <p class="numeric border-t pt-3 text-muted-foreground">
        Flock 24-07, umur 38 minggu
      </p>
    </div>
  </WordCard>
  <WordCard id="sync" @play="upload('done')">
    <div class="grid justify-items-center gap-4">
      <div ref="sync" class="mw-sync numeric" />
      <div class="flex flex-wrap justify-center gap-2">
        <Button variant="outline" size="sm" @click="upload('offline')">
          Tanpa koneksi
        </Button>
        <Button variant="outline" size="sm" @click="upload('error')">
          Server menolak
        </Button>
      </div>
    </div>
  </WordCard>
  <WordCard id="offline" hint="Putuskan koneksinya">
    <div class="grid w-full max-w-72 overflow-clip rounded-xl border bg-background text-sm">
      <div ref="banner" class="mw-offline">
        <div>
          <p class="flex items-start gap-2 px-3 py-2">
            <AapmIcon :name="cut ? 'offline' : 'success'" :size="16" class="mt-0.5 shrink-0" data-mw-tone />
            <span data-mw-text />
          </p>
        </div>
      </div>
      <div class="grid gap-3 p-3">
        <p class="font-medium">
          Recording telur, kandang B
        </p>
        <Button variant="outline" size="sm" class="justify-self-start" :aria-pressed="cut" @click="toggleCable">
          {{ cut ? 'Sambungkan lagi' : 'Putuskan koneksi' }}
        </Button>
      </div>
    </div>
  </WordCard>
  <WordCard id="status-change" @play="nextStatus">
    <div class="flex w-full max-w-72 items-center justify-between gap-3 rounded-xl border bg-background p-3 text-sm">
      <div class="min-w-0">
        <p class="truncate font-medium">
          Faktur INV-0412
        </p>
        <p class="numeric text-muted-foreground">
          Rp 18.750.000
        </p>
      </div>
      <span ref="chip" class="mw-status" data-tone="warning"><i aria-hidden="true" /><span data-mw-label>Menunggu persetujuan</span></span>
    </div>
  </WordCard>
  <WordCard id="checklist" @play="runJob">
    <div class="grid w-full max-w-64 gap-3 text-sm">
      <p class="font-medium">
        Impor recording Juni
      </p>
      <ol ref="tasks" class="mw-tasks" aria-label="Langkah impor">
        <li>Membaca berkas</li>
        <li>Memeriksa 1.240 baris</li>
        <li>Menyimpan</li>
      </ol>
    </div>
  </WordCard>
  <WordCard id="progress-stages" @play="runStages">
    <div class="grid w-full max-w-72 gap-3 text-sm">
      <p class="flex items-baseline justify-between gap-3">
        <span class="font-medium">Impor recording Juni</span>
        <span class="numeric text-muted-foreground" aria-hidden="true">{{ percent }}%</span>
      </p>
      <div ref="bar" class="mw-stages" aria-label="Impor recording Juni">
        <span>Unggah</span>
        <span>Periksa</span>
        <span>Simpan</span>
      </div>
    </div>
  </WordCard>
  <WordCard id="retry" @play="startRetry">
    <div class="grid min-h-36 w-full max-w-72 content-center text-sm">
      <div v-if="!loaded" :key="round" ref="panel" class="grid gap-3 rounded-xl border bg-background p-3" role="group" aria-label="Grafik HDP gagal dimuat">
        <div class="flex items-start gap-2">
          <AapmIcon name="warning" :size="16" class="mt-0.5 shrink-0 text-danger" />
          <div class="min-w-0">
            <p class="font-medium">
              Grafik HDP gagal dimuat
            </p>
            <p data-mw-countdown class="text-muted-foreground" />
          </div>
        </div>
        <div class="flex flex-wrap gap-2">
          <Button size="sm" data-mw-retry>
            <span data-mw-retry-icon class="inline-grid"><AapmIcon name="refresh" :size="14" /></span>Coba sekarang
          </Button>
          <Button variant="ghost" size="sm" data-mw-cancel>
            Batal
          </Button>
        </div>
      </div>
      <p v-else class="flex items-center justify-center gap-2 text-muted-foreground">
        <AapmIcon name="success" :size="16" class="text-success" />Grafik HDP dimuat
      </p>
    </div>
  </WordCard>
  <WordCard id="threshold" @play="take => take > 1 && runHeat()">
    <div ref="sensor" class="grid w-52 gap-1 rounded-xl border bg-card p-4 text-sm">
      <p class="flex items-center gap-2 text-muted-foreground">
        <AapmIcon name="temperature" :size="16" />Suhu kandang B
      </p>
      <p class="numeric font-display text-3xl font-semibold">
        {{ heat.toLocaleString('id-ID', { minimumFractionDigits: 1 }) }} °C
      </p>
      <p data-mw-reason class="text-xs" />
    </div>
  </WordCard>
</template>
