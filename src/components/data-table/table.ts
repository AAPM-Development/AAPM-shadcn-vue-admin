import type { Column, ColumnDef, OnChangeFn, PaginationState, Row, RowData, Table } from '@tanstack/vue-table'
import type { Component } from 'vue'

import {
  columnFacetingFeature,
  columnFilteringFeature,
  columnPinningFeature,
  columnResizingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  createFacetedRowModel,
  createFacetedUniqueValues,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  createTableHook,
  filterFn_arrHas,
  filterFn_includesString,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
} from '@tanstack/vue-table'
import { unref } from 'vue'

import { DEFAULT_PAGE_SIZE } from '@/constants/app'

export interface FacetedFilterOption<T extends string = string> {
  label: string
  value: T
  icon?: Component
  /** Categorical tone (components/aapm/tone): shown as a dot next to the option and its badge. */
  tone?: string
}

export interface DataTableToolbarFilter {
  column: string
  title: string
  options: FacetedFilterOption[]
}

export interface DataTableServerPagination {
  state: PaginationState
  rowCount: number
  onChange: OnChangeFn<PaginationState>
}

/**
 * The page to stay on once a response confirms the total: the last one when the current page no longer exists.
 * Call it where the query lives, not in the table, so an old total never overrides a page change under way.
 */
export function clampServerPageIndex(state: PaginationState, rowCount: number): PaginationState {
  if (rowCount <= 0 || state.pageSize <= 0)
    return state

  const lastPageIndex = Math.ceil(rowCount / state.pageSize) - 1
  return state.pageIndex > lastPageIndex ? { ...state, pageIndex: lastPageIndex } : state
}

export const dataTableFeatures = tableFeatures({
  columnFacetingFeature,
  facetedRowModel: createFacetedRowModel(),
  facetedUniqueValues: createFacetedUniqueValues(),
  columnFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  columnPinningFeature,
  columnResizingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
  rowSelectionFeature,
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  filterFns: {
    arrHas: filterFn_arrHas,
    includesString: filterFn_includesString,
  },
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    datetime: sortFn_datetime,
    text: sortFn_text,
  },
})

const dataTableHook = createTableHook({
  features: dataTableFeatures,
  enableRowSelection: true,
})

export function useDataTable<T extends RowData>(
  options: Parameters<typeof dataTableHook.useAppTable<T>>[0],
) {
  return dataTableHook.useAppTable<T>({
    initialState: {
      pagination: {
        pageIndex: 0,
        pageSize: DEFAULT_PAGE_SIZE,
      },
    },
    ...options,
    // Unwrap before TanStack's merge falls back to the ref when its value is undefined.
    get rowCount() {
      return unref(options.rowCount)
    },
  })
}

export type DataTableColumn<T extends RowData, TValue = any> = Column<typeof dataTableFeatures, T, TValue>
export type DataTableColumnDef<T extends RowData, TValue = any> = ColumnDef<typeof dataTableFeatures, T, TValue>
export type DataTableInstance<T extends RowData> = Table<typeof dataTableFeatures, T>
export type DataTableRow<T extends RowData> = Row<typeof dataTableFeatures, T>

/** Where a column goes when rows are shown as cards. `select` and `actions` columns place themselves. */
export type DataTableCardSlot = 'title' | 'badge' | 'field' | 'hidden'

/**
 * How a table adapts to its space. The table measures its own width (not the viewport), so it
 * behaves the same next to an open sidebar, in a dialog or on a phone.
 */
export interface DataTableLayout {
  /** Accessible name of the scroll region, e.g. "Tabel pengguna" */
  label?: string
  /** Column ids hidden while the table is narrower than 56rem (secondary data such as phone numbers) */
  secondary?: readonly string[]
  /** Column ids that hold a figure (amount, quantity): heading and cells end at the right, digits under digits */
  end?: readonly string[]
  /** Column id -> place in the card view. Default: the first data column is the title, the rest are fields */
  card?: Readonly<Record<string, DataTableCardSlot>>
  /** Column id -> label shown next to a field in the card view (defaults to the column id) */
  labels?: Readonly<Record<string, string>>
  /** 'auto' shows cards below 40rem; 'table' and 'cards' force one view */
  view?: 'auto' | 'table' | 'cards'
}

export interface DataTableProps<T extends RowData> {
  columns: DataTableColumnDef<T>[]
  data: readonly T[]
  loading?: boolean
  serverPagination?: DataTableServerPagination
  layout?: DataTableLayout
}

/** Below this table width the rows become cards (view: 'auto'). */
export const DATA_TABLE_CARD_BREAKPOINT = 640
