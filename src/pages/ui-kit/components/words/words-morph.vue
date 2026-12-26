<script setup lang="ts">
import type { ActionState, ShapeName } from '@/components/aapm/motion/words'

import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import AutoHeight from '@/components/aapm/motion/auto-height.vue'
import { flip, growFrom, MorphButton, MorphIcon, MorphText, play, shareElement } from '@/components/aapm/motion/words'
import { Button } from '@/components/ui/button'

import WordCard from './word-card.vue'
import WordsMorphMore from './words-morph-more.vue'

const SetSurfaces = defineAsyncComponent(() => import('./words-morph-surfaces.vue'))

/* Morph icon */
const playing = shallowRef(false)
const menu = shallowRef(false)
const dark = shallowRef(false)
const added = shallowRef(false)
const pairs = [
  { on: playing, names: ['play', 'pause'], label: 'Putar' },
  { on: menu, names: ['menu', 'close'], label: 'Menu' },
  { on: dark, names: ['sun', 'moon'], label: 'Mode gelap' },
  { on: added, names: ['plus', 'check'], label: 'Tambah' },
] as const
function flipIcons() {
  pairs.forEach((p, i) => setTimeout(() => (p.on.value = !p.on.value), i * 120))
}

/* Morph shape */
const SHAPE_STORY: { shape: ShapeName, label: string, color: string }[] = [
  { shape: 'egg', label: 'Telur', color: 'text-(--warning-fill)' },
  { shape: 'drop', label: 'Air minum', color: 'text-(--chart-2)' },
  { shape: 'leaf', label: 'Pakan', color: 'text-(--chart-1)' },
  { shape: 'barn', label: 'Kandang', color: 'text-(--chart-3)' },
  { shape: 'shield', label: 'Biosekuriti', color: 'text-(--chart-4)' },
]
const scene = shallowRef(0)
const story = computed(() => SHAPE_STORY[scene.value % SHAPE_STORY.length]!)

/* Morph text */
const STATUS = ['Simpan', 'Menyimpan', 'Tersimpan']
const status = shallowRef(0)

/* Morph button */
const save = shallowRef<ActionState>('idle')
const send = shallowRef<ActionState>('idle')
function act(state: typeof save, end: ActionState) {
  if (state.value !== 'idle' && state.value !== 'failed')
    return
  state.value = 'busy'
  setTimeout(() => (state.value = end), 1300)
  if (end === 'done')
    setTimeout(() => (state.value = 'idle'), 3300)
}
const saveNow = () => act(save, 'done')
const sendNow = () => act(send, 'failed')

/* Morph surface */
const open = shallowRef(false)
const trigger = useTemplateRef<{ $el: HTMLElement }>('trigger')
const panel = useTemplateRef<HTMLElement>('panel')
async function openPanel() {
  if (open.value)
    return
  open.value = true
  await nextTick()
  growFrom(panel.value!, trigger.value!.$el)
  panel.value!.focus({ preventScroll: true })
}
async function closePanel() {
  if (!panel.value)
    return
  await growFrom(panel.value, trigger.value!.$el, { leave: true }).finished
  open.value = false
  trigger.value?.$el.focus({ preventScroll: true })
}

/* Shared element */
const FARMS = [
  { id: 'a', name: 'Kandang A', eggs: '12.480', color: 'bg-[color-mix(in_oklab,var(--chart-1)_32%,var(--card))]' },
  { id: 'b', name: 'Kandang B', eggs: '11.905', color: 'bg-[color-mix(in_oklab,var(--chart-2)_32%,var(--card))]' },
  { id: 'c', name: 'Kandang C', eggs: '9.760', color: 'bg-[color-mix(in_oklab,var(--chart-3)_32%,var(--card))]' },
]
const farm = shallowRef<(typeof FARMS)[number]>()
const detail = useTemplateRef<HTMLElement>('detail')
const farmCards = useTemplateRef<HTMLElement[]>('farmCards')
async function show(next: (typeof FARMS)[number] | undefined) {
  const before = farm.value
  const from = next ? farmCards.value?.[FARMS.indexOf(next)] : detail.value
  if (!from)
    return
  await shareElement(from, async () => {
    farm.value = next
    await nextTick()
  }, () => (next ? detail.value : farmCards.value?.[FARMS.indexOf(before!)]))
}

/* Layout */
const chips = ref(['Layer', 'Pullet', 'DOC', 'Jagung', 'Dedak', 'Vaksin', 'Tray', 'Solar'])
const chipList = useTemplateRef<HTMLElement>('chipList')
let sorted = false
function reorder() {
  if (!chipList.value)
    return
  void flip(chipList.value, async () => {
    chips.value = sorted ? [...chips.value].reverse().sort((a, b) => a.length - b.length || b.localeCompare(a)) : [...chips.value].sort()
    sorted = !sorted
    await nextTick()
  })
}

const more = shallowRef(false)
const eggs = shallowRef(false)

/* Push / pop */
const deep = shallowRef(false)
const view = useTemplateRef<HTMLElement>('view')
async function go(to: boolean) {
  const x = to ? 28 : -28
  await play(view.value!, { opacity: [1, 0], transform: ['none', `translateX(${-x}px)`] }, { duration: 130, ease: 'exit', fill: 'forwards' }).finished
  deep.value = to
  await nextTick()
  view.value!.getAnimations().forEach(a => a.cancel())
  play(view.value!, { opacity: [0, 1], transform: [`translateX(${x}px)`, 'none'] }, { spring: 'settle', calm: 'in' })
}
</script>

<template>
  <WordCard id="morph" @play="flipIcons">
    <div class="flex flex-wrap justify-center gap-2.5">
      <Button v-for="p in pairs" :key="p.label" variant="outline" class="size-14 rounded-full" :aria-label="p.label" :aria-pressed="p.on.value" @click="p.on.value = !p.on.value">
        <MorphIcon :name="p.names[p.on.value ? 1 : 0]" :size="24" />
      </Button>
    </div>
  </WordCard>

  <WordCard id="morph-shape" @play="take => (scene = take - 1)">
    <div class="grid justify-items-center gap-2">
      <MorphIcon :name="`shape:${story.shape}`" :size="112" spring="soft" class="aapm-motion" :class="story.color" />
      <MorphText :text="story.label" class="text-sm font-medium" />
    </div>
  </WordCard>

  <WordCard id="morph-text" @play="take => (status = (take - 1) % 3)">
    <MorphText :text="STATUS[status]!" class="font-display text-4xl font-semibold tracking-display" />
  </WordCard>

  <WordCard id="morph-button" @play="take => take > 1 && saveNow()">
    <div class="flex flex-wrap items-center justify-center gap-3">
      <MorphButton :state="save" label="Simpan" @click="saveNow" />
      <MorphButton :state="send" variant="outline" label="Kirim laporan" busy-label="Mengirim…" failed-label="Gagal, coba lagi" @click="sendNow" />
    </div>
  </WordCard>

  <WordCard id="morph-surface" hint="Tekan tombolnya">
    <Button ref="trigger" class="self-end" :aria-expanded="open" @click="openPanel">
      <AapmIcon name="egg" :size="16" />Catat telur
    </Button>
    <div v-if="open" ref="panel" role="group" aria-label="Catat telur" tabindex="-1" class="absolute inset-3 grid content-between rounded-xl border bg-popover p-4 text-popover-foreground shadow-(--elevation-pop) outline-none" @keydown.esc="closePanel">
      <div>
        <p class="font-semibold">
          Catat telur
        </p>
        <p class="text-sm text-muted-foreground">
          Kandang A, pagi ini
        </p>
      </div>
      <div class="flex justify-end gap-2">
        <Button variant="ghost" @click="closePanel">
          Batal
        </Button>
        <Button @click="closePanel">
          Simpan
        </Button>
      </div>
    </div>
  </WordCard>

  <WordCard id="shared" hint="Ketuk satu kandang">
    <div v-if="!farm" class="grid w-full grid-cols-3 gap-2">
      <button v-for="f in FARMS" :key="f.id" ref="farmCards" type="button" class="grid aspect-square content-end rounded-xl p-3 text-start aapm-focus" :class="f.color" @click="show(f)">
        <span class="text-sm font-semibold">{{ f.name }}</span>
      </button>
    </div>
    <button v-else ref="detail" type="button" class="grid h-full w-full content-between rounded-xl p-4 text-start aapm-focus" :class="farm.color" @click="show(undefined)">
      <span class="flex items-center gap-2 text-sm"><AapmIcon name="back" :size="16" />{{ farm.name }}</span>
      <span class="numeric font-display text-4xl font-semibold">{{ farm.eggs }}</span>
    </button>
  </WordCard>

  <WordCard id="layout" @play="reorder">
    <div ref="chipList" class="flex max-w-72 flex-wrap justify-center gap-2">
      <span v-for="c in chips" :key="c" class="rounded-lg border bg-background px-3 py-1.5 text-sm font-medium">{{ c }}</span>
    </div>
  </WordCard>

  <WordCard id="resize" @play="more = !more">
    <div class="w-full max-w-64 rounded-xl border p-4">
      <p class="text-sm font-semibold">
        Panen pagi
      </p>
      <AutoHeight>
        <p v-if="!more" class="text-sm text-muted-foreground">
          12.480 butir
        </p>
        <dl v-else class="grid grid-cols-2 gap-1 text-sm">
          <dt class="text-muted-foreground">
            Baik
          </dt><dd class="numeric text-end">
            12.310
          </dd>
          <dt class="text-muted-foreground">
            Retak
          </dt><dd class="numeric text-end">
            142
          </dd>
          <dt class="text-muted-foreground">
            Pecah
          </dt><dd class="numeric text-end">
            28
          </dd>
        </dl>
      </AutoHeight>
    </div>
  </WordCard>

  <WordCard id="crossfade" @play="eggs = !eggs">
    <div class="mw-swap font-display text-3xl font-semibold">
      <span :data-off="eggs || undefined">1.842,5 kg</span>
      <span :data-off="!eggs || undefined">29.480 butir</span>
    </div>
  </WordCard>

  <WordCard id="push-pop" hint="Buka satu baris">
    <div class="w-full max-w-72 overflow-clip rounded-xl border">
      <div ref="view" class="grid h-36 content-start">
        <template v-if="!deep">
          <button v-for="n in ['Penerimaan jagung', 'Pakan starter', 'Vaksin ND']" :key="n" type="button" class="flex h-12 items-center justify-between border-b px-4 text-sm last:border-0 hover:bg-muted/50 aapm-focus" @click="go(true)">
            {{ n }}<AapmIcon name="chevronRight" :size="16" class="text-muted-foreground" />
          </button>
        </template>
        <div v-else class="grid gap-2 p-4 text-sm">
          <button type="button" class="flex items-center gap-1 justify-self-start rounded-sm font-medium aapm-focus" @click="go(false)">
            <AapmIcon name="back" :size="16" />Kembali
          </button>
          <p class="text-muted-foreground">
            24 karung, diterima gudang pukul 08.40.
          </p>
        </div>
      </div>
    </div>
  </WordCard>
  <WordsMorphMore />
  <SetSurfaces />
</template>
