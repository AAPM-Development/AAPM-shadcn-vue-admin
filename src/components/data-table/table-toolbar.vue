<script setup lang="ts" generic="T extends RowData">
import type { RowData } from '@tanstack/vue-table'

import { XIcon } from '@lucide/vue'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

import type { DataTableInstance, DataTableToolbarFilter } from './table'

import DataTableFacetedFilter from './faceted-filter.vue'
import DataTableViewOptions from './view-options.vue'

interface DataTableToolbarProps<T extends RowData> {
  /** What the list holds, at the start of the card. */
  title?: string
  filters?: DataTableToolbarFilter[]
  searchColumn: string
  searchPlaceholder: string
  table: DataTableInstance<T>
}

const props = withDefaults(defineProps<DataTableToolbarProps<T>>(), {
  title: undefined,
  filters: () => [],
})

const isFiltered = computed(() => props.table.atoms.columnFilters.get().length > 0)
const searchColumn = computed(() => props.table.getColumn(props.searchColumn))

function handleSearchInput(event: Event) {
  searchColumn.value?.setFilterValue((event.target as HTMLInputElement).value)
}
</script>

<template>
  <!-- Wraps instead of overflowing: search, filters and the trailing actions each keep their own size -->
  <div class="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2">
    <h2 v-if="title" class="me-auto font-display text-base leading-6 font-semibold tracking-title wrap-anywhere">
      {{ title }}
    </h2>
    <div class="flex min-w-0 flex-wrap items-center gap-2" :class="title ? 'max-sm:w-full' : 'flex-1'">
      <Input
        v-if="searchColumn"
        :model-value="(searchColumn.getFilterValue() as string) ?? ''"
        :placeholder="searchPlaceholder"
        class="h-8 w-full min-w-0 sm:w-[200px] lg:w-[250px]"
        @input="handleSearchInput"
      />

      <div v-if="filters.length" class="flex flex-wrap gap-2">
        <template v-for="filter in filters" :key="filter.column">
          <DataTableFacetedFilter
            v-if="table.getColumn(filter.column)"
            :column="table.getColumn(filter.column)"
            :options="filter.options"
            :title="filter.title"
          />
        </template>
      </div>

      <Button
        v-if="isFiltered"
        variant="ghost"
        class="h-8 px-2 lg:px-3"
        @click="table.resetColumnFilters()"
      >
        Atur ulang
        <XIcon class="size-4" />
      </Button>
    </div>

    <div class="flex shrink-0 items-center gap-2">
      <DataTableViewOptions :table="table" />
      <slot name="actions" />
    </div>
  </div>
</template>
