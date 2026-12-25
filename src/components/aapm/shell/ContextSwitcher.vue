<script setup lang="ts">
import type { ActiveContext, ContextScope } from '@/design-system/contracts'

import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

/**
 * Company → site (UI-FND-004, ERP UX-03). The active pair is always visible; with one company and
 * one site there is nothing to choose, so it is a plain label. Past seven sites a search appears.
 * The component only emits the choice — the app asks about unsaved work and switches.
 */
const props = defineProps<{ scope: ContextScope }>()
const emit = defineEmits<{ change: [next: ActiveContext] }>()

const open = shallowRef(false)
const company = computed(() => props.scope.companies.find(c => c.id === props.scope.active.companyId))
const site = computed(() => company.value?.sites.find(s => s.id === props.scope.active.siteId))
const siteCount = computed(() => props.scope.companies.reduce((n, c) => n + c.sites.length, 0))
const searchable = computed(() => siteCount.value > 7)
const fixed = computed(() => siteCount.value <= 1)
const summary = computed(() => `${company.value?.name ?? 'Tanpa perusahaan'} · ${site.value?.name ?? 'Tanpa lokasi'}`)

function isActive(companyId: string, siteId: string) {
  return companyId === props.scope.active.companyId && siteId === props.scope.active.siteId
}

function choose(companyId: string, siteId: string) {
  open.value = false
  if (!isActive(companyId, siteId))
    emit('change', { companyId, siteId })
}
</script>

<template>
  <span v-if="fixed" data-slot="context-switcher" class="inline-flex min-w-0 items-center gap-2 text-sm" :title="summary">
    <AapmIcon name="farmSite" :size="16" class="shrink-0 text-muted-foreground" />
    <span class="grid min-w-0 leading-tight">
      <span class="truncate text-micro text-muted-foreground">{{ company?.name }}</span>
      <span class="truncate font-medium">{{ site?.name }}</span>
    </span>
  </span>

  <Popover v-else v-model:open="open">
    <PopoverTrigger as-child>
      <button
        type="button"
        data-slot="context-switcher"
        :aria-label="`Konteks: ${summary}. Ganti perusahaan atau lokasi`"
        :title="summary"
        class="group inline-flex min-h-9 max-w-full min-w-0 items-center gap-2 rounded-full border border-border/70 bg-background/60 py-1 ps-1.5 pe-2.5 text-start text-sm shadow-(--shadow-card) hover:bg-muted/60 aapm-motion aapm-focus aapm-press"
      >
        <span class="grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
          <AapmIcon name="farmSite" :size="15" />
        </span>
        <span class="grid min-w-0 leading-tight">
          <span class="truncate text-micro text-muted-foreground">{{ company?.name }}</span>
          <span class="truncate font-medium">{{ site?.name }}</span>
        </span>
        <AapmIcon name="chevronDown" :size="14" class="ms-1 shrink-0 text-muted-foreground aapm-motion group-data-[state=open]:rotate-180" />
      </button>
    </PopoverTrigger>
    <PopoverContent align="start" :side-offset="8" class="w-[min(22rem,calc(100vw-2rem))] rounded-2xl p-1.5 shadow-(--shadow-pop)">
      <Command class="rounded-surface-core bg-transparent">
        <CommandInput v-if="searchable" placeholder="Cari perusahaan atau lokasi…" />
        <CommandList aria-label="Perusahaan dan lokasi" class="max-h-[min(24rem,60dvh)]">
          <CommandEmpty>Tidak ada lokasi yang cocok.</CommandEmpty>
          <CommandGroup v-for="c in scope.companies" :key="c.id" :heading="c.name" class="[&_[cmdk-group-heading]]:wrap-anywhere">
            <CommandItem
              v-for="s in c.sites"
              :key="s.id"
              :value="`${s.id} ${c.name} ${s.name}`"
              class="min-h-10 gap-2.5 rounded-lg aapm-focus"
              :data-current="isActive(c.id, s.id) ? '' : undefined"
              @select="choose(c.id, s.id)"
            >
              <AapmIcon name="location" :size="15" class="shrink-0 text-muted-foreground" />
              <span class="grid min-w-0 flex-1 leading-tight">
                <span class="wrap-anywhere">{{ s.name }}</span>
                <span v-if="s.detail" class="text-xs wrap-anywhere text-muted-foreground">{{ s.detail }}</span>
              </span>
              <AapmIcon v-if="isActive(c.id, s.id)" name="success" :size="15" class="shrink-0 text-primary" label="Aktif" />
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </PopoverContent>
  </Popover>
</template>
