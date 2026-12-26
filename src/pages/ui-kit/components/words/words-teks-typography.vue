<script setup lang="ts">
import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import { useWord } from '@/components/aapm/motion/words'
import { annotate, diffText, fitNumber, liveTime, markMatches, secret, shineOnce, splitFlap, typePlaceholder } from '@/components/aapm/motion/words/typography'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import WordCard from './word-card.vue'

const record = useTemplateRef<HTMLElement>('record')
useWord(record, shineOnce)

const board = useTemplateRef<HTMLElement>('board')
const PLATES = ['BA 9414 LO', 'BA 8127 QT', 'BM 7730 AU']
const next = (take: number) => splitFlap(board.value!, PLATES[(take - 1) % PLATES.length]!)

const circled = useTemplateRef<HTMLElement>('circled')
const underlined = useTemplateRef<HTMLElement>('underlined')
useWord(circled, el => annotate(el, 'circle', { tone: '--danger' }))
useWord(underlined, el => annotate(el, 'underline', { seed: 3 }))

const jobs = ref([['Timbang sampel 50 ekor', true], ['Semprot kandang C dan ganti sekam di sisi utara', false], ['Kirim laporan panen', false]] as [string, boolean][])

const query = shallowRef('kan')
const found = shallowRef(0)
const list = useTemplateRef<HTMLElement>('list')
watch([list, query], ([el], _, onCleanup) => {
  if (!el)
    return
  const marks = markMatches(el, query.value)
  found.value = marks.count
  onCleanup(marks.clear)
}, { immediate: true, flush: 'post' })

const hintField = useTemplateRef<HTMLElement>('hintField')
useWord(hintField, el => typePlaceholder(el.querySelector('input')!, ['faktur 0412', 'kandang B', 'jagung pipil']))

const since = new Date(Date.now() - 118_000).toISOString()
const earlier = new Date(Date.now() - 3 * 3600_000 - 60_000).toISOString()
const times = useTemplateRef<HTMLTimeElement[]>('times')
watch(times, (all, _, onCleanup) => {
  const stops = all?.map(el => liveTime(el)) ?? []
  onCleanup(() => stops.forEach(stop => stop()))
}, { immediate: true, flush: 'post' })

const account = useTemplateRef<HTMLElement>('account')
useWord(account, el => secret(el, () => '1400 2288 4821'))

const wide = shallowRef(true)
const sum = useTemplateRef<HTMLElement>('sum')
useWord(sum, el => fitNumber(el, 1_250_750_000, { prefix: 'Rp ' }))

const memo = useTemplateRef<HTMLElement>('memo')
const NOTES = ['Pakan kandang B dikurangi dua karung mulai Senin.', 'Pakan kandang B dan C dikurangi satu karung mulai Rabu pagi.']
const edit = (take: number) => take > 1 && diffText(memo.value!, NOTES[(take - 1) % 2]!)
</script>

<template>
  <WordCard id="shine-text" v-slot="{ take }">
    <p class="text-center text-lg">
      Kandang D mencapai <strong :key="take" ref="record" class="mw-shine font-display text-2xl">rekor 92,6%</strong>
    </p>
  </WordCard>

  <WordCard id="split-flap" @play="next">
    <div class="grid justify-items-center gap-1">
      <p class="text-sm text-muted-foreground">
        Truk di gerbang
      </p>
      <p ref="board" class="numeric rounded-lg border bg-background px-4 py-2 font-mono text-2xl font-semibold">
        BA 0000 AA
      </p>
    </div>
  </WordCard>

  <WordCard id="annotate" v-slot="{ take }">
    <p :key="take" class="max-w-64 text-center text-lg leading-9">
      Pakan menyerap <span ref="circled">68% biaya</span>, jadi <span ref="underlined">sisa di tempat pakan perlu dilihat setiap pagi</span>.
    </p>
  </WordCard>

  <WordCard id="strike" hint="Centang tugasnya">
    <ul class="grid w-full max-w-64 gap-2.5 text-sm">
      <li v-for="job in jobs" :key="job[0]">
        <label class="flex items-start gap-2.5"><input v-model="job[1]" type="checkbox" class="mt-0.5 size-4 shrink-0 accent-(--primary)"><span><span class="mw-strike" :data-done="job[1] || undefined">{{ job[0] }}</span></span></label>
      </li>
    </ul>
  </WordCard>

  <WordCard id="match-mark" hint="Ketik untuk mencari">
    <div class="grid w-full max-w-64 gap-2 text-sm">
      <Label for="mw-cari">Cari di daftar</Label>
      <Input id="mw-cari" v-model="query" autocomplete="off" />
      <ul ref="list" class="grid gap-1">
        <li>Kandang Padang Kalumpang</li>
        <li>Gudang pakan pusat</li>
        <li>Kantor Parambahan</li>
      </ul>
      <p role="status" class="text-muted-foreground">
        {{ found }} cocok
      </p>
    </div>
  </WordCard>

  <WordCard id="placeholder-type" v-slot="{ take }">
    <div :key="take" ref="hintField" class="grid w-full max-w-64 gap-2">
      <Label :for="`mw-contoh-${take}`">Cari apa saja</Label>
      <Input :id="`mw-contoh-${take}`" placeholder="Faktur, kandang, atau bahan" autocomplete="off" />
    </div>
  </WordCard>

  <WordCard id="roll-label" hint="Tunjuk tombolnya">
    <Button size="lg">
      <span class="mw-roll-label" data-alt="Mulai 14 hari"><span>Coba Farm Monitoring</span></span>
    </Button>
  </WordCard>

  <WordCard id="arrow-nudge" hint="Tunjuk tautannya">
    <a href="#kata-arrow-nudge" class="mw-arrow rounded-sm font-medium text-primary aapm-focus" @click.prevent>
      Lihat laporan pekan ini
      <svg class="mw-arrow-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path data-mw-stem d="M2 8H15" /><path data-mw-tip d="M7 4L11 8L7 12" /></svg>
    </a>
  </WordCard>

  <WordCard id="live-time" hint="Berganti sendiri tiap menit">
    <ul class="grid w-full max-w-64 divide-y text-sm">
      <li v-for="[what, at] in [['Panen kandang B', since], ['Pakan masuk', earlier], ['Vaksin ND', '2026-10-12T08:30:00+07:00']]" :key="what" class="flex justify-between py-2">
        {{ what }}<time ref="times" :datetime="at" class="text-muted-foreground" />
      </li>
    </ul>
  </WordCard>

  <WordCard id="reveal-secret" hint="Tekan ikon mata">
    <div class="grid gap-1 text-sm">
      <span class="text-muted-foreground">Rekening pemasok</span>
      <span ref="account" class="flex items-center gap-2"><span data-mw-secret class="numeric min-w-36 text-lg font-medium">•••• •••• 4821</span><Button size="icon-sm" variant="ghost"><AapmIcon name="view" :size="18" /></Button></span>
    </div>
  </WordCard>

  <WordCard id="fit-number" hint="Ubah lebar kartunya">
    <div class="grid w-full max-w-72 gap-3">
      <div class="rounded-xl border bg-background p-3" :class="wide ? 'w-full' : 'w-36'">
        <p class="text-sm text-muted-foreground">
          Penjualan
        </p>
        <p ref="sum" class="numeric font-display text-2xl font-semibold" />
      </div>
      <Button size="sm" variant="outline" class="justify-self-start" @click="wide = !wide">
        {{ wide ? 'Sempitkan' : 'Lebarkan' }}
      </Button>
    </div>
  </WordCard>

  <WordCard id="diff-text" @play="edit">
    <p ref="memo" class="min-h-20 max-w-64 text-pretty">
      Pakan kandang B dikurangi dua karung mulai Senin.
    </p>
  </WordCard>
</template>
