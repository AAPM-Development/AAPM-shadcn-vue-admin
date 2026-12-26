<script setup lang="ts">
import { useWord } from '@/components/aapm/motion/words'
import { denyLock, favorite, heartbeat, recording, setBattery, setLevel, setLock, setSignal, voiceLevel } from '@/components/aapm/motion/words/sensors'
import { Button } from '@/components/ui/button'

import WordCard from './word-card.vue'

const tanks = useTemplateRef<HTMLElement[]>('tanks')
const SILOS = [['Silo 1', [0.64, 0.92, 0.48]], ['Silo 2', [0.38, 0.14, 0.81]]] as const
function fill(take: number) {
  return SILOS.forEach(([, levels], i) => {
    const share = levels[(take - 1) % 3]!
    setLevel(tanks.value![i]!, share, { detail: `${(share * 5).toLocaleString('id-ID', { maximumFractionDigits: 1 })} ton` })
  })
}

const memo = useTemplateRef<HTMLElement>('memo')
useWord(memo, recording)

/* Voice: a made-up speaker, or the real microphone once it is asked for */
const voice = useTemplateRef<HTMLElement>('voice')
const heard = shallowRef<'contoh' | 'mikrofon' | 'ditolak'>('contoh')
let analyser: AnalyserNode | undefined
let stream: MediaStream | undefined
let audio: AudioContext | undefined
function pretend() {
  const t = performance.now() / 1000
  const talking = Math.sin(t * 0.9) > -0.35
  return talking ? 0.35 + 0.35 * Math.abs(Math.sin(t * 5.1)) + 0.25 * Math.abs(Math.sin(t * 11.7)) : 0
}
let hush = () => {}
useWord(voice, el => (hush = voiceLevel(el, pretend)))
async function listen() {
  if (analyser)
    return
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    audio = new AudioContext()
    analyser = audio.createAnalyser()
    analyser.fftSize = 512
    audio.createMediaStreamSource(stream).connect(analyser)
    hush()
    hush = voiceLevel(voice.value!, analyser)
    heard.value = 'mikrofon'
  }
  catch {
    heard.value = 'ditolak'
  }
}
onBeforeUnmount(() => {
  hush()
  stream?.getTracks().forEach(track => track.stop())
  void audio?.close()
})

const star = useTemplateRef<HTMLElement>('star')
useWord(star, el => favorite(el))

const lock = useTemplateRef<HTMLElement>('lock')
const locked = shallowRef(true)
const why = shallowRef('')
watch([lock, locked], () => lock.value && setLock(lock.value, locked.value), { flush: 'post', immediate: true })
function edit() {
  why.value = locked.value ? 'Periode November sudah dikunci.' : 'Jurnal November bisa diubah.'
  if (locked.value)
    denyLock(lock.value!)
}
function toggle() {
  locked.value = !locked.value
  why.value = ''
}

const bars = useTemplateRef<HTMLElement[]>('bars')
const DEVICES = [['Sensor kandang A', [4, 3, 1]], ['Sensor kandang B', [2, 4, 0]], ['Timbangan gudang', [0, 2, 4]]] as const
const tune = (take: number) => DEVICES.forEach(([, levels], i) => setSignal(bars.value![i]!, levels[(take - 1) % 3]!))

const cells = useTemplateRef<HTMLElement[]>('cells')
const POWER = [['Timbangan', [[0.42, true], [0.78, true], [0.96, true]]], ['Sensor suhu', [[0.64, false], [0.34, false], [0.12, false]]]] as const
const charge = (take: number) => POWER.forEach(([, states], i) => setBattery(cells.value![i]!, ...(states[(take - 1) % 3] as [number, boolean])))

const pulse = useTemplateRef<HTMLElement>('pulse')
const quiet = useTemplateRef<HTMLElement>('quiet')
useWord(pulse, (el) => {
  const life = heartbeat(el)
  const clock = setInterval(life.beat, 1600)
  life.beat()
  return () => {
    clearInterval(clock)
    life.stop()
  }
})
useWord(quiet, el => heartbeat(el, { staleAfter: 2000 }).stop)
</script>

<template>
  <WordCard id="fill-level" @play="fill">
    <div class="flex gap-6">
      <div v-for="[name] in SILOS" :key="name" class="grid justify-items-center gap-2 text-sm">
        <div ref="tanks" class="mw-level h-32 w-20 rounded-t-lg rounded-b-3xl border-2" :aria-label="name">
          <span data-mw-figure class="numeric font-display text-xl font-semibold" />
        </div>
        <span>{{ name }}</span>
      </div>
    </div>
  </WordCard>

  <WordCard id="recording" v-slot="{ take }">
    <div :key="take" class="flex items-center gap-4 rounded-full border bg-background py-2 ps-4 pe-2">
      <span ref="memo" class="mw-rec font-medium"><span data-mw-time>00:00</span></span>
      <span class="text-sm text-muted-foreground">Catatan suara kandang B</span>
    </div>
  </WordCard>

  <WordCard id="voice-level" hint="Coba dengan mikrofon">
    <div class="grid justify-items-center gap-4">
      <span ref="voice" class="mw-voice h-14! gap-1.5!" />
      <Button size="sm" variant="outline" @click="listen">
        Pakai mikrofon
      </Button>
      <p role="status" class="text-sm text-muted-foreground">
        {{ heard === 'contoh' ? 'Suara contoh' : heard === 'mikrofon' ? 'Mendengar mikrofon' : 'Mikrofon tidak diizinkan' }}
      </p>
    </div>
  </WordCard>

  <WordCard id="favorite" hint="Tekan bintangnya">
    <div class="flex w-full max-w-64 items-center justify-between rounded-xl border bg-card py-2 ps-4 pe-2">
      <span class="text-sm"><span class="block font-medium">Flock Desember</span><span class="text-muted-foreground">Kandang A, 7.200 ekor</span></span>
      <button ref="star" type="button" class="mw-fav grid size-10 place-items-center rounded-lg hover:bg-accent aapm-focus [&>svg:first-child]:size-6" aria-label="Favorit: Flock Desember" />
    </div>
  </WordCard>

  <WordCard id="lock" hint="Coba ubah, lalu buka kuncinya">
    <div class="grid w-full max-w-64 gap-3 text-sm">
      <div class="flex items-center justify-between rounded-xl border bg-card p-4">
        <span class="font-medium">November 2026</span><span ref="lock" class="mw-lock flex items-center gap-2 text-muted-foreground"><span data-mw-label /></span>
      </div>
      <div class="flex gap-2">
        <Button size="sm" variant="outline" @click="edit">
          Ubah jurnal
        </Button><Button size="sm" variant="ghost" @click="toggle">
          {{ locked ? 'Buka kunci' : 'Kunci' }}
        </Button>
      </div>
      <p role="status" class="min-h-5 text-muted-foreground">
        {{ why }}
      </p>
    </div>
  </WordCard>

  <WordCard id="signal" @play="tune">
    <ul class="grid w-full max-w-64 gap-4 text-sm">
      <li v-for="[name] in DEVICES" :key="name" class="flex items-center justify-between">
        {{ name }}<span ref="bars" class="mw-signal" />
      </li>
    </ul>
  </WordCard>

  <WordCard id="battery" @play="charge">
    <ul class="grid w-full max-w-56 gap-4 text-sm">
      <li v-for="[name] in POWER" :key="name" class="flex items-center justify-between pe-1">
        {{ name }}<span ref="cells" class="mw-battery" :aria-label="`Baterai ${name}`" />
      </li>
    </ul>
  </WordCard>

  <WordCard id="heartbeat" hint="Satu denyut tiap data datang">
    <ul class="grid w-full max-w-72 gap-4 text-sm">
      <li class="flex items-center justify-between">
        Suhu kandang A<span ref="pulse" class="mw-beat"><span data-mw-dot /><span data-mw-beat-text /></span>
      </li>
      <li class="flex items-center justify-between">
        Amonia kandang C<span ref="quiet" class="mw-beat text-muted-foreground"><span data-mw-dot /><span data-mw-beat-text /></span>
      </li>
    </ul>
  </WordCard>
</template>
