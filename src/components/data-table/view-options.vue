<script setup lang="ts" generic="T extends RowData">
import type { RowData } from '@tanstack/vue-table'

import { RefreshCcwIcon, Settings2Icon } from '@lucide/vue'

import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

import type { DataTableColumn, DataTableInstance } from './table'

interface DataTableViewOptionsProps {
  table: DataTableInstance<T>
}

const props = defineProps<DataTableViewOptionsProps>()

const columns = computed(() => props.table.getAllColumns()
  .filter(
    column =>
      typeof column.accessorFn !== 'undefined' && column.getCanHide(),
  ))

/** The column's `meta.label`: the heading in words, where the id is a field name such as `phoneNumber`. */
function columnLabel(column: DataTableColumn<T>) {
  return (column.columnDef.meta as { label?: string } | undefined)?.label ?? column.id
}

function resetColumnVisible() {
  columns.value.forEach(column => column.toggleVisibility(true))
}
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <Button
        variant="outline"
        size="sm"
        class="hidden h-8 ml-auto lg:flex"
      >
        <Settings2Icon class="size-4 mr-2" />
        Tampilan kolom
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" class="w-[150px]">
      <DropdownMenuLabel>Tampilkan kolom</DropdownMenuLabel>
      <DropdownMenuSeparator />

      <DropdownMenuCheckboxItem
        v-for="column in columns"
        :key="column.id"
        class="capitalize"
        :model-value="column.getIsVisible()"
        @update:model-value="(value:boolean) => column.toggleVisibility(!!value)"
      >
        {{ columnLabel(column) }}
      </DropdownMenuCheckboxItem>

      <DropdownMenuSeparator />
      <DropdownMenuItem
        class="capitalize"
        @click="resetColumnVisible"
      >
        <RefreshCcwIcon />
        Atur ulang
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
