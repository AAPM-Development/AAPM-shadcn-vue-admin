<script setup lang="ts">
import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import { useWord } from '@/components/aapm/motion/words'
import { barRace, bulkBar, crosshair, donut, dropPin, gauge, heatmap, legend, liveLine, morphLine, resizeColumns, rowExpand, setBullet, sortable } from '@/components/aapm/motion/words/data'
import { Button } from '@/components/ui/button'

import WordCard from './word-card.vue'

const COOPS = [['Kandang A', '27.450', '91,2%'], ['Kandang B', '26.180', '88,4%'], ['Kandang C', '24.900', '83,3%'], ['Kandang D', '28.010', '92,6%']] as const

const sorted = useTemplateRef<HTMLTableElement>('sorted')
useWord(sorted, el => sortable(el))

const expanding = useTemplateRef<HTMLElement>('expanding')
useWord(expanding, rowExpand)
const ORDERS = [['PO-0118', 'Jagung 1.200 kg', 'Rp 6.840.000'], ['PO-0119', 'Dedak 800 kg', 'Rp 2.960.000'], ['PO-0120', 'Konsentrat 350 kg', 'Rp 3.115.000']] as const

const bar = useTemplateRef<HTMLElement>('bar')
const scope = useTemplateRef<HTMLElement>('scope')
useWord(bar, el => bulkBar(el, scope.value!))
const clearAll = () => scope.value!.querySelectorAll<HTMLInputElement>('input:checked').forEach(box => box.click())

/* Donut: two months of cost */
const COST = [
  [{ value: 68, label: 'Pakan', tone: '--chart-1' }, { value: 14, label: 'Tenaga kerja', tone: '--chart-2' }, { value: 11, label: 'Obat dan vaksin', tone: '--chart-3' }, { value: 7, label: 'Listrik', tone: '--chart-4' }],
  [{ value: 61, label: 'Pakan', tone: '--chart-1' }, { value: 19, label: 'Tenaga kerja', tone: '--chart-2' }, { value: 9, label: 'Obat dan vaksin', tone: '--chart-3' }, { value: 11, label: 'Listrik', tone: '--chart-4' }],
]
const ring = useTemplateRef<SVGSVGElement>('ring')
let cost: ReturnType<typeof donut> | undefined
useWord(ring, el => (cost = donut(el, COST[0]!, { label: 'Biaya produksi', total: 'Biaya', format: value => `${value}%` })))

const dial = useTemplateRef<HTMLElement>('dial')
const HEAT = [28.4, 31.2, 26.1, 33.8]
const measure = (take: number) => gauge(dial.value!, HEAT[take % HEAT.length]!, { min: 18, max: 38, unit: ' °C', zones: [{ to: 24, tone: '--info', label: 'dingin' }, { to: 30, tone: '--success', label: 'nyaman' }, { to: 38, tone: '--danger', label: 'terlalu panas' }] })

/* Heatmap: ten weeks of eggs, a dip in the seventh */
const DAY = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' })
const days = Array.from({ length: 70 }, (_, i) => {
  const value = Math.round(26_000 + Math.sin(i / 9) * 1400 + ((i * 37) % 11) * 90 - (i > 43 && i < 50 ? 3200 : 0))
  return { value, label: `${DAY.format(new Date(2026, 9, 5 + i))}, ${value.toLocaleString('id-ID')} butir` }
})
const heat = useTemplateRef<HTMLElement>('heat')
useWord(heat, el => heatmap(el, days, { label: 'Produksi harian, sepuluh pekan' }))

/* Crosshair and morphing line share one scale: HDP */
const WEEK = [86.1, 87.4, 87.0, 89.2, 88.6, 90.8, 91.2]
const MONTH = Array.from({ length: 30 }, (_, i) => 84 + i * 0.22 + Math.sin(i / 2.1) * 1.3)
const yOf = (value: number) => 92 - ((value - 84) / 9) * 84
const read = WEEK.map((value, i) => ({ x: 6 + i * 38, y: yOf(value), label: `${['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'][i]}, ${value.toLocaleString('id-ID')}%` }))
const reading = useTemplateRef<HTMLElement>('reading')
useWord(reading, el => crosshair(el, read, { width: 240, height: 100, label: 'HDP pekan ini' }))

const line = useTemplateRef<SVGPathElement>('line')
const fill = useTemplateRef<SVGPathElement>('fill')
const range = shallowRef<7 | 30>(7)
const draw = () => line.value && morphLine(line.value, range.value === 7 ? WEEK : MONTH, { area: fill.value!, min: 83, max: 93 })
watch([line, range], draw, { flush: 'post' })

const SERIES = [['a', 'Kandang A', '--chart-1', [52, 60, 66, 71]], ['b', 'Kandang B', '--chart-2', [44, 49, 58, 55]], ['c', 'Kandang C', '--chart-3', [38, 46, 41, 50]]] as const
const chart = useTemplateRef<HTMLElement>('chart')
useWord(chart, el => legend(el))

/* Bar race */
const RACE = [{ a: 91.2, b: 88.4, c: 83.3, d: 92.6 }, { a: 90.1, b: 92.9, c: 86.7, d: 89.4 }, { a: 93.4, b: 90.2, c: 91.1, d: 88.0 }]
const racing = useTemplateRef<HTMLElement>('racing')
let race: ReturnType<typeof barRace> | undefined
useWord(racing, (el) => {
  race = barRace(el, { max: 100, format: value => `${value.toLocaleString('id-ID', { minimumFractionDigits: 1 })}%` })
  race.update(RACE[0]!)
  return race
})

const bullets = useTemplateRef<HTMLElement[]>('bullets')
const GOALS = [['HDP', [0.82, 0.91], 0.9], ['Panen terkirim', [0.96, 0.88], 0.95], ['Pakan sesuai jatah', [0.74, 0.79], 0.85]] as const
const aim = (take: number) => GOALS.forEach(([, values, target], i) => setBullet(bullets.value![i]!, values[take % 2]!, target))

/* Live line: a sensor that reports for as long as the card is on the page */
const wire = useTemplateRef<SVGSVGElement>('wire')
const now = shallowRef(28.4)
useWord(wire, (el) => {
  const sensor = liveLine(el, { points: 24, interval: 1000, min: 25, max: 33 })
  let t = 0
  const next = () => {
    t++
    now.value = Math.round((28.6 + Math.sin(t / 3) * 1.6 + Math.sin(t * 1.7) * 0.5) * 10) / 10
    sensor.push(now.value)
  }
  for (let i = 0; i < 24; i++)
    next()
  const clock = setInterval(next, 1000)
  return () => {
    clearInterval(clock)
    sensor.stop()
  }
})

const pins = useTemplateRef<HTMLElement[]>('pins')
const PINS = [['Padang Rantang', '18%', '58%'], ['Parambahan', '48%', '34%'], ['Gudang pusat', '76%', '66%']] as const
const drop = () => pins.value?.forEach((pin, i, all) => dropPin(pin, i, all.length))

const sized = useTemplateRef<HTMLTableElement>('sized')
useWord(sized, el => resizeColumns(el))
</script>

<template>
  <WordCard id="sort-rows" hint="Tekan judul kolom">
    <table ref="sorted" class="mw-sort w-full max-w-80 text-sm">
      <thead>
        <tr class="border-b text-start text-muted-foreground">
          <th data-mw-sort data-mw-type="text" class="py-2 text-start font-medium">
            <button type="button" class="rounded-sm aapm-focus">
              Kandang
            </button>
          </th>
          <th data-mw-sort data-mw-type="number" class="py-2 text-end font-medium">
            <button type="button" class="rounded-sm aapm-focus">
              Butir
            </button>
          </th>
          <th data-mw-sort data-mw-type="number" class="py-2 text-end font-medium">
            <button type="button" class="rounded-sm aapm-focus">
              HDP
            </button>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="[name, eggs, hdp] in COOPS" :key="name" class="border-b last:border-0">
          <td class="py-2">
            {{ name }}
          </td>
          <td class="numeric py-2 text-end">
            {{ eggs }}
          </td>
          <td class="numeric py-2 text-end">
            {{ hdp }}
          </td>
        </tr>
      </tbody>
    </table>
  </WordCard>

  <WordCard id="row-expand" hint="Buka satu baris">
    <table ref="expanding" class="mw-row-expand w-full max-w-80 text-sm" data-mw-single>
      <thead class="sr-only">
        <tr><th>Rincian</th><th>Pesanan</th><th>Nilai</th></tr>
      </thead>
      <tbody>
        <template v-for="[id, what, total] in ORDERS" :key="id">
          <tr class="border-t">
            <td class="w-9 py-1.5">
              <button type="button" data-mw-expand :aria-label="`Rincian ${id}`" class="grid size-8 place-items-center rounded-md text-muted-foreground aapm-focus">
                <AapmIcon name="chevronRight" :size="16" />
              </button>
            </td>
            <td class="py-1.5 font-medium">
              {{ id }}
            </td>
            <td class="numeric py-1.5 text-end">
              {{ total }}
            </td>
          </tr>
          <tr data-mw-detail hidden>
            <td colspan="3">
              <div>
                <div>
                  <p class="pb-3 ps-9 text-muted-foreground">
                    {{ what }}, dikirim 14 Desember ke gudang pusat.
                  </p>
                </div>
              </div>
            </td>
          </tr>
        </template>
      </tbody>
    </table>
  </WordCard>

  <WordCard id="bulk-bar" hint="Centang, lalu Shift klik yang lain">
    <div class="grid w-full max-w-72 gap-2 text-sm">
      <ul ref="scope" class="overflow-clip rounded-xl border bg-background" aria-label="Faktur jatuh tempo">
        <li class="border-b px-3 py-2">
          <label class="flex items-center gap-2 text-muted-foreground"><input type="checkbox" data-mw-select-all class="size-4 accent-(--primary)">Pilih semua</label>
        </li>
        <li v-for="id in ['INV-0412', 'INV-0413', 'INV-0414', 'INV-0415']" :key="id" class="px-3 py-1.5">
          <label class="flex items-center gap-2"><input type="checkbox" data-mw-select class="size-4 accent-(--primary)">{{ id }}</label>
        </li>
      </ul>
      <div ref="bar" class="mw-bulk flex items-center justify-between gap-2 rounded-xl border bg-popover py-1.5 ps-3 pe-1.5 shadow-(--elevation-pop)" role="group" aria-label="Aksi untuk pilihan">
        <span data-mw-count class="font-medium" />
        <span class="flex gap-1"><Button size="sm" variant="ghost" @click="clearAll">Batal</Button><Button size="sm">Kirim pengingat</Button></span>
      </div>
    </div>
  </WordCard>

  <WordCard id="donut" @play="take => take > 1 && cost?.update(COST[(take - 1) % 2]!)">
    <svg ref="ring" class="mw-donut size-44" aria-label="Biaya produksi" />
  </WordCard>

  <WordCard id="gauge" @play="measure">
    <div ref="dial" class="mw-gauge" aria-label="Suhu kandang B" />
  </WordCard>

  <WordCard id="heatmap" hint="Tunjuk satu hari">
    <div class="grid gap-2">
      <div ref="heat" class="mw-heat" />
    </div>
  </WordCard>

  <WordCard id="crosshair" hint="Gerakkan penunjuk di grafik">
    <div ref="reading" class="mw-crosshair w-full max-w-80 rounded-lg border bg-background">
      <svg viewBox="0 0 240 100" preserveAspectRatio="none" class="block h-32 w-full text-primary" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path vector-effect="non-scaling-stroke" stroke-linejoin="round" :d="`M${read.map(p => `${p.x} ${p.y}`).join('L')}`" />
      </svg>
    </div>
  </WordCard>

  <WordCard id="chart-morph" hint="Ganti rentangnya">
    <div class="grid w-full max-w-80 gap-3">
      <div class="flex gap-1" role="group" aria-label="Rentang waktu">
        <Button v-for="n in ([7, 30] as const)" :key="n" size="sm" :variant="range === n ? 'secondary' : 'ghost'" :aria-pressed="range === n" @click="range = n">
          {{ n }} hari
        </Button>
      </div>
      <svg viewBox="0 0 240 90" preserveAspectRatio="none" class="h-28 w-full text-primary" role="img" :aria-label="`HDP ${range} hari terakhir, naik ke 91,2%`">
        <path ref="fill" fill="currentColor" opacity="0.12" /><path ref="line" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
      </svg>
    </div>
  </WordCard>

  <WordCard id="legend-toggle" hint="Matikan satu kandang">
    <div ref="chart" class="mw-legend grid w-full max-w-80 gap-3">
      <div class="flex h-32 items-end gap-4 border-b px-2" role="img" aria-label="Panen per pekan untuk tiga kandang">
        <div v-for="week in 4" :key="week" class="flex h-full flex-1 items-end gap-1">
          <span v-for="[id, , tone, values] in SERIES" :key="id" :data-mw-series="id" class="flex-1 rounded-t-sm" :style="{ height: `${values[week - 1]! * 1.3}%`, background: `var(${tone})` }" />
        </div>
      </div>
      <div class="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <button v-for="[id, name, tone] in SERIES" :key="id" type="button" :data-mw-for="id" class="flex items-center gap-1.5 rounded-sm py-1 aapm-focus" :style="{ '--mw-tone': `var(${tone})` }">
          <span data-mw-swatch aria-hidden="true" />{{ name }}
        </button>
      </div>
    </div>
  </WordCard>

  <WordCard id="bar-race" @play="take => take > 1 && race?.update(RACE[(take - 1) % RACE.length]!)">
    <ol ref="racing" class="mw-race grid w-full max-w-80 gap-2 text-sm" aria-label="Kandang terbaik pekan ini">
      <li v-for="[id, name] in [['a', 'Kandang A'], ['b', 'Kandang B'], ['c', 'Kandang C'], ['d', 'Kandang D']]" :key="id" :data-mw-id="id" class="grid grid-cols-[1rem_5.5rem_1fr_3.25rem] items-center gap-2">
        <span data-mw-rank class="text-muted-foreground" /><span>{{ name }}</span>
        <span class="h-3 overflow-clip rounded-full bg-muted"><span data-mw-bar class="block h-full rounded-full bg-primary" /></span>
        <span data-mw-figure class="text-end font-medium" />
      </li>
    </ol>
  </WordCard>

  <WordCard id="bullet" @play="aim">
    <div class="grid w-full max-w-72 gap-4 text-sm">
      <div v-for="[name] in GOALS" :key="name" class="grid gap-2">
        <span>{{ name }}</span>
        <div ref="bullets" class="mw-bullet" :aria-label="name" />
      </div>
    </div>
  </WordCard>

  <WordCard id="live-line" hint="Sensor mengirim tiap detik">
    <div class="grid w-full max-w-80 gap-2">
      <p class="flex items-baseline justify-between text-sm text-muted-foreground">
        Suhu kandang B<span class="numeric font-display text-xl font-semibold text-foreground">{{ now.toLocaleString('id-ID', { minimumFractionDigits: 1 }) }} °C</span>
      </p>
      <svg ref="wire" viewBox="0 0 320 96" preserveAspectRatio="none" class="mw-live h-24 w-full rounded-lg border bg-background" role="img" aria-label="Suhu kandang B, 24 pembacaan terakhir" />
    </div>
  </WordCard>

  <WordCard id="pin-drop" @play="drop">
    <div class="relative h-40 w-full max-w-80 overflow-clip rounded-xl border bg-muted" role="group" aria-label="Peta lokasi">
      <svg viewBox="0 0 320 160" preserveAspectRatio="none" class="absolute inset-0 size-full text-border" fill="none" stroke="currentColor" stroke-width="6" aria-hidden="true"><path d="M-10 118C70 96 96 40 176 52S250 128 340 92M126 -10C120 40 158 100 150 170" /></svg>
      <span v-for="[name, x, y] in PINS" :key="name" ref="pins" class="mw-pin absolute! -translate-x-1/2 -translate-y-full" :style="{ left: x, top: y }" role="img" :aria-label="name"><AapmIcon name="farmSite" :size="28" /></span>
    </div>
  </WordCard>

  <WordCard id="col-resize" hint="Seret batas kolom">
    <div class="w-full max-w-80 overflow-x-auto" tabindex="0" role="region" aria-label="Tabel stok">
      <table ref="sized" class="mw-col-resize text-sm">
        <thead>
          <tr class="border-b text-muted-foreground">
            <th class="px-2 py-2 text-start font-medium">
              Bahan
            </th><th class="px-2 py-2 text-start font-medium">
              Pemasok
            </th><th class="px-2 py-2 text-end font-medium">
              Stok
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="[a, b, c] in [['Jagung pipil', 'UD Sumber Pangan', '4.200 kg'], ['Dedak', 'CV Tani Makmur', '1.850 kg'], ['Konsentrat', 'PT Pakan Nusantara', '960 kg']]" :key="a" class="border-b last:border-0">
            <td class="truncate px-2 py-2">
              {{ a }}
            </td><td class="truncate px-2 py-2">
              {{ b }}
            </td><td class="numeric truncate px-2 py-2 text-end">
              {{ c }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </WordCard>
</template>
