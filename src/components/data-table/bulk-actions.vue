<script setup lang="ts" generic="T extends RowData">
import type { RowData } from '@tanstack/vue-table'

import { XIcon } from '@lucide/vue'
import { useEventListener } from '@vueuse/core'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

import type { DataTableInstance } from './table'

interface BulkActionsProps<T extends RowData> {
  table: DataTableInstance<T>
  entityName: string
}

const { table, entityName } = defineProps<BulkActionsProps<T>>()

const selectedRows = computed(() => table.getSelectedRowModel().rows)
const selectedCount = computed(() => selectedRows.value.length || 0)

function handleClearSelection() {
  table.resetRowSelection()
}

/** An open dialog or menu takes Escape first. Capture: look before that layer closes itself. */
const OPEN_LAYER = ':is([role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"])[data-state="open"]'
useEventListener('keydown', (event: KeyboardEvent) => {
  if (event.key === 'Escape' && selectedCount.value && !document.querySelector(OPEN_LAYER))
    handleClearSelection()
}, { capture: true })
</script>

<template>
  <div
    v-if="selectedCount"
    :class="cn(
      'fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl',
      'transition-all delay-100 duration-300 ease-out hover:scale-105',
      'focus-visible:ring-ring/50 focus-visible:ring-2 focus-visible:outline-none',
    )"
  >
    <section
      :class="cn(
        'p-2 shadow-xl',
        'rounded-xl border',
        'bg-background/95 supports-backdrop-filter:bg-background/60 backdrop-blur-lg',
        'flex items-center gap-x-2',
      )"
    >
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger as-child>
            <Button
              variant="outline"
              size="icon"
              class="size-6 rounded-full"
              aria-label="Hapus pilihan"
              title="Hapus pilihan (Esc)"
              @click="handleClearSelection"
            >
              <XIcon />
              <span class="sr-only">Hapus pilihan</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Hapus pilihan (Esc)</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <Separator
        class="h-5"
        orientation="vertical"
        aria-hidden="true"
      />

      <section id="bulk-actions-description" class="flex items-center gap-x-1 text-sm">
        <Badge
          class="min-w-8 rounded-lg"
          :aria-label="`${selectedCount} dipilih`"
        >
          {{ selectedCount }}
        </Badge>
        {{ entityName }} dipilih
      </section>

      <Separator
        class="h-5"
        orientation="vertical"
        aria-hidden="true"
      />

      <slot />
    </section>
  </div>
</template>
