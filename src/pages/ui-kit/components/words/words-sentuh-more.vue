<script setup lang="ts">
import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import WaitRing from '@/components/aapm/kit/WaitRing.vue'
import { holdToConfirm, pullToRefresh, reorder, useWord } from '@/components/aapm/motion/words'
import { Button } from '@/components/ui/button'

import WordCard from './word-card.vue'

/* Hold to confirm */
const held = useTemplateRef<{ $el: HTMLElement }>('held')
const removed = shallowRef(false)
useWord(computed(() => held.value?.$el), el => holdToConfirm(el, () => {
  removed.value = true
  setTimeout(() => (removed.value = false), 2400)
}))

/* Pull to refresh: touch pulls, everything else has the button */
const NEWS = ['Panen pagi tercatat', 'Faktur 0412 terkirim', 'Stok jagung diperbarui', 'Suhu kandang B normal', 'Vaksin ND dijadwalkan']
const inbox = ref(NEWS.slice(0, 3))
const loading = shallowRef(false)
const box = useTemplateRef<HTMLElement>('box')
const mark = useTemplateRef<HTMLElement>('mark')
async function reload() {
  loading.value = true
  await new Promise(resolve => setTimeout(resolve, 1200))
  inbox.value = [NEWS[(NEWS.indexOf(inbox.value[0]!) + NEWS.length - 1) % NEWS.length]!, ...inbox.value].slice(0, 4)
  loading.value = false
}
useWord(box, el => pullToRefresh(el, reload, { mark: mark.value! }))

/* Reorder: the list tells the data, the data renders the list */
const steps = ref(['Timbang sampel', 'Beri vitamin', 'Bersihkan tempat minum', 'Catat suhu'])
const sortable = useTemplateRef<HTMLElement>('sortable')
useWord(sortable, el => reorder(el, {
  onMove(from, to) {
    steps.value.splice(to, 0, ...steps.value.splice(from, 1))
    return nextTick()
  },
}))
</script>

<template>
  <WordCard id="hold-confirm" hint="Tekan dan tahan">
    <div class="grid justify-items-center gap-3">
      <Button ref="held" variant="destructive">
        <AapmIcon name="delete" :size="16" />Tahan untuk menghapus
      </Button>
      <p role="status" class="min-h-5 text-sm text-muted-foreground">
        {{ removed ? 'Catatan dihapus.' : '' }}
      </p>
    </div>
  </WordCard>
  <WordCard id="pull-refresh" hint="Layar sentuh: tarik ke bawah">
    <div class="grid w-full max-w-64 gap-2">
      <div ref="box" class="relative h-36 overflow-y-auto rounded-xl border bg-background">
        <div ref="mark" data-mw-pull class="mw-pull">
          <svg data-mw-pull-arrow viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5V18M6.5 12.5L12 18L17.5 12.5" /></svg>
          <WaitRing data-mw-pull-busy kind="pure" />
        </div>
        <ul class="divide-y text-sm">
          <li v-for="text in inbox" :key="text" class="px-3 py-2.5">
            {{ text }}
          </li>
        </ul>
      </div>
      <Button size="sm" variant="outline" :disabled="loading" @click="reload">
        <AapmIcon name="refresh" :size="14" />Muat ulang
      </Button>
    </div>
  </WordCard>
  <WordCard id="reorder" hint="Seret, atau Spasi lalu panah">
    <ol ref="sortable" class="grid w-full max-w-64 gap-1.5" aria-label="Urutan pekerjaan pagi">
      <li v-for="step in steps" :key="step" class="flex items-center gap-1 rounded-lg border bg-card py-1 ps-1 pe-3 text-sm">
        <button type="button" data-mw-handle :aria-label="`Pindahkan ${step}`" class="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground aapm-focus">
          <AapmIcon name="grip" :size="16" />
        </button>{{ step }}
      </li>
    </ol>
  </WordCard>
</template>
