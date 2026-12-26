<script setup lang="ts">
import type { AcceptableValue } from 'reka-ui'

import type { WordGroup } from '@/components/aapm/motion/words/catalog'

import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import { WORD_GROUPS, WORDS } from '@/components/aapm/motion/words/catalog'
import TableLoading from '@/components/data-table/table-loading.vue'
import { BasicPage } from '@/components/global-layout'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

import { WORD_QUERY } from './components/words/word-query'

/* MotionWords: every motion word of the theme, live. One group at a time; a search looks through all of them. */
/** A slow connection sees the loader after 300 ms instead of an empty page. */
const section = (loader: () => Promise<{ default: Component }>) => defineAsyncComponent({ loader, delay: 300, loadingComponent: () => h(TableLoading, { class: 'col-span-full' }) })
const SECTIONS: Record<WordGroup, Component> = {
  morph: section(() => import('./components/words/words-morph.vue')),
  masuk: section(() => import('./components/words/words-masuk.vue')),
  teks: section(() => import('./components/words/words-teks.vue')),
  sentuh: section(() => import('./components/words/words-sentuh.vue')),
  form: section(() => import('./components/words/words-form.vue')),
  status: section(() => import('./components/words/words-status.vue')),
  alur: section(() => import('./components/words/words-alur.vue')),
  data: section(() => import('./components/words/words-data.vue')),
  latar: section(() => import('./components/words/words-latar.vue')),
}
const groups = Object.keys(WORD_GROUPS) as WordGroup[]

const route = useRoute()
const linked = WORDS.find(w => `#kata-${w.id}` === route.hash)
const group = shallowRef<WordGroup>(linked?.group ?? 'morph')
const query = shallowRef('')
provide(WORD_QUERY, query)
const shown = computed(() => (query.value.trim() ? groups : [group.value]))
const found = computed(() => WORDS.filter(w => `${w.id} ${w.name} ${w.use}`.toLowerCase().includes(query.value.trim().toLowerCase())).length)

/** Slow motion, to see what a word really does. Covers CSS and element.animate(), which run nearly all of them. */
const speed = shallowRef('1')
let frame = 0
watch(speed, (rate) => {
  cancelAnimationFrame(frame)
  const step = () => {
    document.getAnimations().forEach(a => a.playbackRate !== Number(rate) && a.updatePlaybackRate(Number(rate)))
    if (rate !== '1')
      frame = requestAnimationFrame(step)
  }
  step()
})
onBeforeUnmount(() => cancelAnimationFrame(frame))
const setSpeed = (value: AcceptableValue | AcceptableValue[]) => typeof value === 'string' && value && (speed.value = value)
</script>

<template>
  <BasicPage title="MotionWords" :description="`${WORDS.length} kata gerak tema AAPM. Lihat, coba, lalu salin satu baris kodenya.`">
    <template #actions>
      <div class="flex min-w-0 flex-wrap items-center gap-3">
        <ToggleGroup type="single" variant="outline" size="sm" :model-value="speed" aria-label="Kecepatan" @update:model-value="setSpeed">
          <ToggleGroupItem v-for="[v, t] in [['1', '1×'], ['0.5', '0,5×'], ['0.2', '0,2×']]" :key="v" :value="v!" :aria-label="`Kecepatan ${t}`">
            {{ t }}
          </ToggleGroupItem>
        </ToggleGroup>
        <div class="relative w-52">
          <AapmIcon name="search" :size="16" class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input v-model="query" type="search" placeholder="Cari kata gerak" aria-label="Cari kata gerak" class="ps-9" />
        </div>
      </div>
    </template>
    <div class="sticky top-14 z-20 -mx-4 mb-4 overflow-x-auto bg-background px-4 py-2 sm:-mx-6 sm:px-6">
      <Tabs :model-value="query.trim() ? '' : group" @update:model-value="(query = '', group = $event as WordGroup)">
        <TabsList>
          <TabsTrigger v-for="g in groups" :key="g" :value="g">
            {{ WORD_GROUPS[g] }}
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </div>

    <div class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))] gap-4">
      <component :is="SECTIONS[g]" v-for="g in shown" :key="g" />
    </div>
    <p v-if="!found" role="status" class="py-16 text-center text-muted-foreground">
      Tidak ada kata gerak untuk “{{ query }}”.
    </p>
  </BasicPage>
</template>

<route lang="yaml">
meta:
  title: 'MotionWords'
  icon: 'move'
  permission: 'system.design'
</route>
