<script setup lang="ts">
import { useIntersectionObserver } from '@vueuse/core'

import type { MotionWord, WordId } from '@/components/aapm/motion/words/catalog'

import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import { WORDS } from '@/components/aapm/motion/words/catalog'
import MorphIcon from '@/components/aapm/motion/words/MorphIcon.vue'
import { Button } from '@/components/ui/button'

import { WORD_QUERY } from './word-query'

/** One motion word: a stage that plays, when to use it, and the line of code. */
const props = defineProps<{
  id: WordId
  /** For words the hand drives: what to do on the stage. Replaces the replay button. */
  hint?: string
}>()
const emit = defineEmits<{ play: [take: number] }>()
defineSlots<{ default: (p: { take: number }) => unknown }>()

const word: MotionWord = WORDS.find(w => w.id === props.id)!
const query = inject(WORD_QUERY, shallowRef(''))
const shown = computed(() => `${word.id} ${word.name} ${word.use}`.toLowerCase().includes(query.value.trim().toLowerCase()))

const stage = useTemplateRef<HTMLElement>('stage')
const take = shallowRef(0)
async function run() {
  take.value++
  await nextTick()
  emit('play', take.value)
}
const { stop } = useIntersectionObserver(stage, ([entry]) => {
  if (!entry?.isIntersecting)
    return
  stop()
  if (!props.hint)
    void run()
}, { threshold: 0.6 })

const copied = shallowRef(false)
async function copy() {
  await navigator.clipboard.writeText(word.code)
  copied.value = true
  setTimeout(() => (copied.value = false), 1600)
}
</script>

<template>
  <article v-if="shown" :id="`kata-${id}`" data-slot="word-card" class="row-span-2 grid min-w-0 scroll-mt-36 grid-cols-1 grid-rows-subgrid gap-0 rounded-xl border bg-card">
    <div ref="stage" class="relative grid min-h-52 min-w-0 place-items-center overflow-clip rounded-t-xl p-5">
      <slot :take="take" />
    </div>
    <div class="grid min-w-0 content-start gap-2 border-t p-4">
      <div class="flex min-w-0 items-center justify-between gap-2">
        <h3 class="truncate text-base font-semibold">
          {{ word.name }}
        </h3>
        <Button v-if="!hint" variant="ghost" size="sm" class="-my-1 -me-2 text-muted-foreground" :aria-label="`Ulangi ${word.name}`" @click="run">
          <AapmIcon name="refresh" :size="14" />Ulangi
        </Button>
        <span v-else class="shrink-0 text-xs text-muted-foreground">{{ hint }}</span>
      </div>
      <p class="text-sm text-pretty text-muted-foreground">
        {{ word.use }}
      </p>
      <details class="group text-sm">
        <summary class="cursor-pointer rounded-sm font-medium text-foreground aapm-focus">
          Kode dan batasan
        </summary>
        <div class="mt-2 grid min-w-0 gap-2">
          <div class="flex min-w-0 items-start gap-1 rounded-lg bg-muted py-1 ps-3 pe-1">
            <code class="min-w-0 flex-1 py-1.5 font-mono text-xs wrap-anywhere">{{ word.code }}</code>
            <Button variant="ghost" size="icon-sm" :aria-label="copied ? 'Tersalin' : 'Salin kode'" @click="copy">
              <MorphIcon :name="copied ? 'check' : 'copy'" :size="16" />
            </Button>
          </div>
          <p class="text-pretty text-muted-foreground">
            <span class="font-medium text-foreground">Hindari:</span> {{ word.avoid }}
          </p>
        </div>
      </details>
    </div>
  </article>
</template>
