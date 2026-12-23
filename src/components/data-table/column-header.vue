<script setup lang="ts" generic="T extends RowData">
import type { RowData } from '@tanstack/vue-table'

import { ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon, ArrowUpIcon, ChevronsUpDownIcon, EyeOffIcon, PinIcon, PinOffIcon } from '@lucide/vue'
import { computed } from 'vue'

import type { DataTableColumn } from '@/components/data-table/table'

import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

interface DataTableColumnHeaderProps {
  column: DataTableColumn<T>
  title: string
}

const props = defineProps<DataTableColumnHeaderProps>()

const canPinned = computed(() => props.column.getCanPin())
const canSorted = computed(() => props.column.getCanSort())
</script>

<script lang="ts">
export default {
  inheritAttrs: false,
}
</script>

<template>
  <div v-if="canSorted || canPinned" :class="cn('flex items-center space-x-2', $attrs.class ?? '')">
    <DropdownMenu>
      <DropdownMenuTrigger as-child>
        <Button
          variant="ghost"
          size="sm"
          class="-ms-2.5 h-7 px-2.5 text-xs font-semibold data-[state=open]:bg-accent"
        >
          <template v-if="canPinned">
            <PinIcon v-if="props.column.getIsPinned()" class="size-3.5 text-primary" />
          </template>

          <span>{{ title }}</span>

          <template v-if="canSorted">
            <ArrowDownIcon v-if="props.column.getIsSorted() === 'desc'" class="size-3.5 opacity-70" />
            <ArrowUpIcon v-else-if="props.column.getIsSorted() === 'asc'" class="size-3.5 opacity-70" />
            <ChevronsUpDownIcon v-else class="size-3.5 opacity-70" />
          </template>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start">
        <template v-if="canSorted">
          <DropdownMenuItem @click="props.column.toggleSorting(false)">
            <ArrowUpIcon class="mr-2 size-4 text-muted-foreground/70" />
            Urut naik
          </DropdownMenuItem>
          <DropdownMenuItem @click="props.column.toggleSorting(true)">
            <ArrowDownIcon class="mr-2 size-4 text-muted-foreground/70" />
            Urut turun
          </DropdownMenuItem>
          <DropdownMenuItem @click="props.column.clearSorting()">
            <ChevronsUpDownIcon class="mr-2 size-4 text-muted-foreground/70" />
            Hapus pengurutan
          </DropdownMenuItem>
          <DropdownMenuSeparator />
        </template>

        <DropdownMenuItem @click="props.column.toggleVisibility(false)">
          <EyeOffIcon class="mr-2 size-4 text-muted-foreground/70" />
          Sembunyikan
        </DropdownMenuItem>

        <template v-if="canPinned">
          <DropdownMenuSeparator />
          <DropdownMenuItem @click="props.column.pin('start')">
            <ArrowLeftIcon class="mr-2 size-4 text-muted-foreground/70" />
            Sematkan di kiri
          </DropdownMenuItem>
          <DropdownMenuItem @click="props.column.pin('end')">
            <ArrowRightIcon class="mr-2 size-4 text-muted-foreground/70" />
            Sematkan di kanan
          </DropdownMenuItem>
          <DropdownMenuItem @click="props.column.pin(false)">
            <PinOffIcon class="mr-2 size-4 text-muted-foreground/70" />
            Lepas sematan
          </DropdownMenuItem>
        </template>
      </DropdownMenuContent>
    </DropdownMenu>
  </div>

  <div v-else :class="$attrs?.class ?? ''">
    {{ title }}
  </div>
</template>
