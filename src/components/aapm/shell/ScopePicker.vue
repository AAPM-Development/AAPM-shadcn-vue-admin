<script setup lang="ts">
import type { Company } from '@/design-system/contracts'

import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import { Checkbox } from '@/components/ui/checkbox'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

/**
 * Resource scope (UI-FND-014): several sites across companies, for filters and reports. A company
 * is checked when all its sites are and "mixed" when some are; "Semua lokasi" toggles everything.
 * The value is the list of site ids, in company order.
 */
const props = defineProps<{ companies: Company[], label?: string }>()
const model = defineModel<string[]>({ default: () => [] })

const allIds = computed(() => props.companies.flatMap(c => c.sites.map(s => s.id)))
const chosen = computed(() => new Set(model.value))
function state(ids: string[]): boolean | 'indeterminate' {
  const n = ids.filter(id => chosen.value.has(id)).length
  return n === 0 ? false : n === ids.length ? true : 'indeterminate'
}
const companyIds = (c: Company) => c.sites.map(s => s.id)
const ordered = (set: Set<string>) => allIds.value.filter(id => set.has(id))

function toggle(ids: string[]) {
  const next = new Set(chosen.value)
  const all = ids.every(id => next.has(id))
  for (const id of ids)
    all ? next.delete(id) : next.add(id)
  model.value = ordered(next)
}

const summary = computed(() => {
  if (!model.value.length)
    return 'Pilih lokasi'
  if (model.value.length === allIds.value.length)
    return 'Semua lokasi'
  const companies = props.companies.filter(c => c.sites.some(s => chosen.value.has(s.id))).length
  return `${model.value.length} lokasi · ${companies} perusahaan`
})
</script>

<template>
  <Popover>
    <PopoverTrigger as-child>
      <button
        type="button"
        data-slot="scope-picker"
        :aria-label="`${label ?? 'Lingkup lokasi'}: ${summary}`"
        class="group inline-flex min-h-9 max-w-full min-w-0 items-center gap-2 rounded-control border border-input bg-background px-3 text-sm shadow-xs hover:bg-muted/60 aapm-motion aapm-focus aapm-press"
      >
        <AapmIcon name="location" :size="15" class="shrink-0 text-muted-foreground" />
        <span class="min-w-0 truncate">{{ summary }}</span>
        <AapmIcon name="chevronDown" :size="14" class="ms-auto shrink-0 text-muted-foreground aapm-motion group-data-[state=open]:rotate-180" />
      </button>
    </PopoverTrigger>
    <PopoverContent align="start" :side-offset="6" class="w-[min(22rem,calc(100vw-2rem))] rounded-2xl p-1.5 shadow-(--shadow-pop)">
      <div class="grid max-h-[min(26rem,60dvh)] gap-1 overflow-y-auto rounded-surface-core p-1">
        <label class="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-sm font-medium hover:bg-muted aapm-motion">
          <Checkbox aria-label="Semua lokasi" :model-value="state(allIds)" @update:model-value="toggle(allIds)" />
          Semua lokasi
        </label>
        <div class="mx-2 h-px bg-border" />
        <fieldset v-for="c in companies" :key="c.id" class="grid gap-0.5">
          <legend class="sr-only">
            {{ c.name }}
          </legend>
          <label class="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-sm font-medium hover:bg-muted aapm-motion">
            <Checkbox :aria-label="c.name" :model-value="state(companyIds(c))" @update:model-value="toggle(companyIds(c))" />
            <span class="min-w-0 wrap-anywhere">{{ c.name }}</span>
          </label>
          <label v-for="s in c.sites" :key="s.id" class="ms-6 flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-sm hover:bg-muted aapm-motion">
            <Checkbox :aria-label="s.name" :model-value="chosen.has(s.id)" @update:model-value="toggle([s.id])" />
            <span class="grid min-w-0 leading-tight">
              <span class="wrap-anywhere">{{ s.name }}</span>
              <span v-if="s.detail" class="text-xs wrap-anywhere text-muted-foreground">{{ s.detail }}</span>
            </span>
          </label>
        </fieldset>
      </div>
    </PopoverContent>
  </Popover>
</template>
