<script setup lang="ts" generic="T extends RowData">
import type { RowData } from '@tanstack/vue-table'

import { ChevronLeftIcon, ChevronRightIcon, ChevronsLeftIcon, ChevronsRightIcon } from '@lucide/vue'

import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PAGE_SIZES } from '@/constants/app'
import { formatNumber } from '@/lib/format-id'

import type { DataTableInstance } from './table'

interface DataTablePaginationProps {
  table: DataTableInstance<T>
}
const props = defineProps<DataTablePaginationProps>()

const currentPage = computed(() => props.table.atoms.pagination.get().pageIndex + 1)
const currentPageSize = computed(() => props.table.atoms.pagination.get().pageSize)
const totalPages = computed(() => props.table.getPageCount())
const canPreviousPage = computed(() => props.table.getCanPreviousPage())
const canNextPage = computed(() => props.table.getCanNextPage())
/** "11-20 dari 1.284" */
const range = computed(() => {
  const all = props.table.getRowCount()
  const first = (currentPage.value - 1) * currentPageSize.value + 1
  return `${formatNumber(first)}-${formatNumber(Math.min(all, first + currentPageSize.value - 1))} dari ${formatNumber(all)}`
})

function handlePageSizeChange(value: unknown) {
  if (typeof value !== 'string' && typeof value !== 'number')
    return

  const newPageSize = Number(value)
  if (Number.isFinite(newPageSize) && newPageSize > 0)
    props.table.setPageSize(newPageSize)
}
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm">
    <p class="text-muted-foreground numeric">
      {{ range }}
    </p>
    <div class="flex flex-wrap items-center gap-x-6 gap-y-2">
      <div class="flex items-center gap-2">
        <p class="hidden text-muted-foreground @min-[40rem]/list:block">
          Baris per halaman
        </p>
        <Select
          :model-value="`${currentPageSize}`"
          @update:model-value="handlePageSizeChange"
        >
          <SelectTrigger class="h-8 w-18" aria-label="Baris per halaman">
            <SelectValue :placeholder="`${currentPageSize}`" />
          </SelectTrigger>
          <SelectContent side="top">
            <SelectItem v-for="pageSize in PAGE_SIZES" :key="pageSize" :value="`${pageSize}`">
              {{ pageSize }}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
      <p class="whitespace-nowrap numeric">
        Halaman {{ currentPage }} dari {{ totalPages }}
      </p>
      <div class="flex items-center gap-1.5">
        <Button
          variant="outline"
          class="hidden size-8 p-0 lg:flex"
          :disabled="!canPreviousPage"
          @click="table.firstPage()"
        >
          <span class="sr-only">Ke halaman pertama</span>
          <ChevronsLeftIcon class="size-4" />
        </Button>
        <Button
          variant="outline"
          class="size-8 p-0"
          :disabled="!canPreviousPage"
          @click="table.previousPage()"
        >
          <span class="sr-only">Ke halaman sebelumnya</span>
          <ChevronLeftIcon class="size-4" />
        </Button>
        <Button
          variant="outline"
          class="size-8 p-0"
          :disabled="!canNextPage"
          @click="table.nextPage()"
        >
          <span class="sr-only">Ke halaman berikutnya</span>
          <ChevronRightIcon class="size-4" />
        </Button>
        <Button
          variant="outline"
          class="hidden size-8 p-0 lg:flex"
          :disabled="!canNextPage"
          @click="table.lastPage()"
        >
          <span class="sr-only">Ke halaman terakhir</span>
          <ChevronsRightIcon class="size-4" />
        </Button>
      </div>
    </div>
  </div>
</template>
