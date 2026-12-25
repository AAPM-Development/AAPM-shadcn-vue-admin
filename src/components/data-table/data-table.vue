<script setup lang="ts" generic="T extends RowData">
import type { PaginationState, RowData, Updater } from '@tanstack/vue-table'
import type { CSSProperties } from 'vue'

import { FlexRender } from '@tanstack/vue-table'
import { useElementSize, useResizeObserver } from '@vueuse/core'
import { toRef } from 'vue'

import ErpIllustration from '@/components/aapm/kit/ErpIllustration.vue'
import AutoHeight from '@/components/aapm/motion/auto-height.vue'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Table, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useStagedList } from '@/composables/use-staged-list'
import { DEFAULT_PAGE_SIZE } from '@/constants/app'

import type { DataTableCardSlot, DataTableColumn, DataTableInstance, DataTableProps, DataTableRow } from './table'

import { DATA_TABLE_CARD_BREAKPOINT, useDataTable } from './table'
import DataTableLoading from './table-loading.vue'
import DataTablePagination from './table-pagination.vue'

defineOptions({ inheritAttrs: false })

const props = defineProps<DataTableProps<T>>()

defineSlots<{
  'bulk-actions': (props: { table: DataTableInstance<T> }) => any
  'empty': (props: { table: DataTableInstance<T> }) => any
  'toolbar': (props: { table: DataTableInstance<T> }) => any
}>()

const clientPagination = shallowRef<PaginationState>({
  pageIndex: 0,
  pageSize: DEFAULT_PAGE_SIZE,
})

const serverPaginationOptions = {
  manualPagination: computed(() => Boolean(props.serverPagination)),
  rowCount: computed(() => props.serverPagination?.rowCount),
  state: computed(() => ({
    pagination: props.serverPagination?.state ?? clientPagination.value,
  })),
  onPaginationChange: (updater: Updater<PaginationState>) => {
    if (props.serverPagination) {
      props.serverPagination.onChange(updater)
      return
    }

    clientPagination.value = typeof updater === 'function'
      ? updater(clientPagination.value)
      : updater
  },
}

const table = useDataTable<T>({
  columns: toRef(props, 'columns'),
  data: toRef(props, 'data'),
  ...serverPaginationOptions,
})

// Rows that leave on a sort / filter / page change stay rendered for the exit phase.
const { items: rows, leaving } = useStagedList(
  computed(() => table.getRowModel().rows),
  row => row.id,
)

/* ---------- layout: a labelled scroll region, secondary columns, cards on narrow widths ---------- */
const frame = useTemplateRef<HTMLElement>('frame')
const region = useTemplateRef<HTMLElement>('region')
// The table's own width, not the viewport's: next to an open sidebar or in a dialog it adapts the same way.
const { width } = useElementSize(frame)
const view = computed(() => {
  const forced = props.layout?.view ?? 'auto'
  if (forced !== 'auto')
    return forced
  // 0 = not measured yet: stay a table, so the first paint never flashes cards
  return width.value > 0 && width.value < DATA_TABLE_CARD_BREAKPOINT ? 'cards' : 'table'
})
const regionLabel = computed(() => props.layout?.label ?? 'Tabel data')

// The region takes keyboard focus only when it actually scrolls sideways (WCAG 2.1.1).
const scrollable = shallowRef(false)
function measureScroll() {
  const el = region.value
  scrollable.value = !!el && el.scrollWidth > el.clientWidth + 1
}
useResizeObserver(region, measureScroll)
onUpdated(measureScroll)
onMounted(() => nextTick(measureScroll))

const secondary = computed(() => new Set(props.layout?.secondary ?? []))
const ending = computed(() => new Set(props.layout?.end ?? []))
function cellClass(column: DataTableColumn<T>) {
  return [
    { 'bg-card': column.getIsPinned() },
    // secondary data steps aside while the table region is narrower than 56rem
    secondary.value.has(column.id) && '@max-4xl:hidden',
    // figures end where their heading ends; its sort mark stands before it
    ending.value.has(column.id) && 'text-end numeric [&>div]:justify-end [&_[data-slot=dropdown-menu-trigger]]:ms-0 [&_[data-slot=dropdown-menu-trigger]]:-me-2.5 [&_[data-slot=dropdown-menu-trigger]]:flex-row-reverse',
    column.id === 'actions' && 'w-px! text-end [&>*]:ms-auto',
  ]
}

type CardPlace = DataTableCardSlot | 'select' | 'actions'
const cardPlaces = computed(() => {
  const explicit = props.layout?.card ?? {}
  let titled = Object.values(explicit).includes('title')
  const places: Record<string, CardPlace> = {}
  for (const { id } of table.getVisibleLeafColumns()) {
    if (id === 'select' || id === 'radio-select') {
      places[id] = 'select'
    }
    else if (id === 'actions') {
      places[id] = 'actions'
    }
    else if (explicit[id]) {
      places[id] = explicit[id]
    }
    else if (!titled) {
      places[id] = 'title'
      titled = true
    }
    else {
      places[id] = 'field'
    }
  }
  return places
})
function cellsAt(row: DataTableRow<T>, place: CardPlace) {
  return row.getVisibleCells().filter(cell => cardPlaces.value[cell.column.id] === place)
}
const fieldLabel = (id: string) => props.layout?.labels?.[id] ?? id
const selectAllHeader = computed(() => table.getFlatHeaders().find(header => header.column.id === 'select'))

function getCommonPinningStyles(column: DataTableColumn<T>): CSSProperties {
  const isPinned = column.getIsPinned()
  return {
    left: isPinned === 'start' ? `${column.getStart('start')}px` : undefined,
    right: isPinned === 'end' ? `${column.getAfter('end')}px` : undefined,
    position: isPinned ? 'sticky' : 'relative',
    width: `${column.getSize()}px`,
    zIndex: isPinned ? 1 : 0,
  }
}
</script>

<template>
  <!-- One white card: tools, rows in their own frame, pages. The tools stay in reach under the sticky header while the rows pass. -->
  <section data-slot="card" data-kit="list-card" :aria-label="regionLabel" class="@container/list min-w-0 rounded-card bg-card p-4 text-card-foreground shadow-card sm:p-6">
    <div class="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div v-if="$slots.toolbar" data-slot="list-tools" class="-mx-1 -my-2 bg-card px-1 py-2 @min-[48rem]/list:sticky @min-[48rem]/list:top-(--topbar-height) @min-[48rem]/list:z-10">
        <slot name="toolbar" :table="table" />
      </div>

      <!-- Height follows the row count smoothly so the pagination below never jumps. -->
      <AutoHeight>
        <div ref="frame">
          <div v-if="view === 'table'" class="overflow-hidden rounded-control border border-border">
            <!-- The labelled region scrolls sideways (index.css turns off the shadcn container's own scroll) -->
            <div
              ref="region"
              data-aapm-table-region
              role="region"
              :aria-label="regionLabel"
              :tabindex="scrollable ? 0 : undefined"
              class="@container overflow-x-auto rounded-control aapm-focus [&>[data-slot=table-container]]:overflow-visible"
            >
              <Table v-bind="$attrs" :aria-busy="loading || undefined">
                <TableHeader>
                  <TableRow v-for="headerGroup in table.getHeaderGroups()" :key="headerGroup.id">
                    <TableHead
                      v-for="header in headerGroup.headers"
                      :key="header.id"
                      :style="getCommonPinningStyles(header.column)"
                      :class="cellClass(header.column)"
                    >
                      <FlexRender v-if="!header.isPlaceholder" :header="header" />
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <!--
                  Data change (sort / filter / page), staged by useStagedList: rows that leave fade and
                  compress in place (160ms, still in the layout so columns never jump), then rows that
                  stay glide to their new position (FLIP transform, 420ms) and new rows fade in.
                  assets/motion/table.css · tr[data-leaving] / .aapm-row-*
                -->
                <TransitionGroup
                  v-if="!loading"
                  tag="tbody"
                  data-slot="table-body"
                  data-aapm-staged
                  class="[&_tr:last-child]:border-0"
                  move-class="aapm-row-move"
                  enter-active-class="aapm-row-enter-active"
                  enter-from-class="aapm-row-enter-from"
                  leave-active-class="aapm-row-leave-active"
                >
                  <template v-if="rows.length">
                    <TableRow
                      v-for="row in rows"
                      :key="row.id"
                      :data-state="row.getIsSelected() && 'selected'"
                      :data-leaving="leaving.has(row.id) || undefined"
                    >
                      <TableCell
                        v-for="cell in row.getVisibleCells()"
                        :key="cell.id"
                        :style="getCommonPinningStyles(cell.column)"
                        :class="cellClass(cell.column)"
                      >
                        <FlexRender :cell="cell" />
                      </TableCell>
                    </TableRow>
                  </template>

                  <TableRow
                    v-else
                    key="__empty"
                  >
                    <TableCell
                      :colspan="table.getVisibleLeafColumns().length"
                      class="h-24 text-center"
                    >
                      <Empty>
                        <slot name="empty" :table="table">
                          <EmptyHeader>
                            <EmptyMedia>
                              <ErpIllustration name="kosong" />
                            </EmptyMedia>
                            <EmptyTitle>Tidak ada hasil.</EmptyTitle>
                            <EmptyDescription>
                              Coba kata kunci lain atau periksa ejaannya.
                            </EmptyDescription>
                          </EmptyHeader>
                        </slot>
                      </Empty>
                    </TableCell>
                  </TableRow>
                </TransitionGroup>
              </Table>
            </div>
            <DataTableLoading v-if="loading" />
          </div>

          <!-- Card view (narrow tables): the same cells, stacked as title, badges, then labelled fields -->
          <div v-else data-slot="data-cards" class="grid gap-2" :aria-busy="loading || undefined">
            <DataTableLoading v-if="loading" />
            <template v-else-if="rows.length">
              <div v-if="selectAllHeader" class="flex items-center gap-3 px-3 py-1 text-sm text-muted-foreground">
                <FlexRender :header="selectAllHeader" />
                <span>Pilih semua di halaman ini</span>
              </div>
              <ul role="list" :aria-label="regionLabel" class="grid gap-2">
                <li
                  v-for="row in rows"
                  :key="row.id"
                  data-slot="data-card"
                  :data-state="row.getIsSelected() ? 'selected' : undefined"
                  class="min-w-0 rounded-control border border-border bg-card p-3 text-card-foreground data-[state=selected]:border-primary data-[state=selected]:ring-1 data-[state=selected]:ring-primary"
                >
                  <div class="flex min-w-0 items-start gap-3">
                    <div v-for="cell in cellsAt(row, 'select')" :key="cell.id" class="flex h-6 shrink-0 items-center">
                      <FlexRender :cell="cell" />
                    </div>
                    <div data-slot="data-card-title" class="min-w-0 flex-1 font-medium leading-6 wrap-anywhere [&_.truncate:not(.aapm-tone-chip_*)]:max-w-none [&_.truncate:not(.aapm-tone-chip_*)]:overflow-visible [&_.truncate:not(.aapm-tone-chip_*)]:whitespace-normal">
                      <FlexRender v-for="cell in cellsAt(row, 'title')" :key="cell.id" :cell="cell" />
                    </div>
                    <div v-for="cell in cellsAt(row, 'actions')" :key="cell.id" class="-me-1 -mt-1 shrink-0">
                      <FlexRender :cell="cell" />
                    </div>
                  </div>
                  <div v-if="cellsAt(row, 'badge').length" data-slot="data-card-badges" class="mt-2 flex flex-wrap gap-1.5">
                    <FlexRender v-for="cell in cellsAt(row, 'badge')" :key="cell.id" :cell="cell" />
                  </div>
                  <dl v-if="cellsAt(row, 'field').length" class="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
                    <template v-for="cell in cellsAt(row, 'field')" :key="cell.id">
                      <dt class="text-muted-foreground">
                        {{ fieldLabel(cell.column.id) }}
                      </dt>
                      <dd class="min-w-0 wrap-anywhere">
                        <FlexRender :cell="cell" />
                      </dd>
                    </template>
                  </dl>
                </li>
              </ul>
            </template>
            <div v-else class="rounded-control border border-border p-6 text-center">
              <Empty>
                <slot name="empty" :table="table">
                  <EmptyHeader>
                    <EmptyMedia>
                      <ErpIllustration name="kosong" />
                    </EmptyMedia>
                    <EmptyTitle>Tidak ada hasil.</EmptyTitle>
                    <EmptyDescription>
                      Coba kata kunci lain atau periksa ejaannya.
                    </EmptyDescription>
                  </EmptyHeader>
                </slot>
              </Empty>
            </div>
          </div>
        </div>
      </AutoHeight>

      <DataTablePagination v-if="!loading && table.getRowCount()" :table="table" />
    </div>

    <slot v-if="$slots['bulk-actions']" name="bulk-actions" :table="table" />
  </section>
</template>
