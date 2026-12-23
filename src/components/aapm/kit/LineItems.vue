<script setup lang="ts" generic="T">
import { Plus, Trash2 } from '@lucide/vue'
import { useElementSize } from '@vueuse/core'
import { computed, nextTick, useId, useTemplateRef } from 'vue'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/**
 * The lines of a document (what is bought, sold, received): one row of fields per line, a button that adds one, and the total under
 * the amounts it adds up.
 *
 * The table measures its own room. An amount column never gets narrower than 9.999.999.999,99; without room for every column the
 * fields of a line stand under their names, on a phone each name stands beside its field, and on the narrowest phones above it.
 * Nothing scrolls sideways.
 */
export interface LineColumn {
  key: string
  label: string
  /** `text` is read by name and takes the room; `amount` and `quantity` end at the right; `choice` is a short list. */
  kind?: 'text' | 'amount' | 'quantity' | 'choice'
}
export interface LineField {
  'id': string
  'aria-label': string
  'aria-invalid'?: 'true'
  'aria-describedby'?: string
}

const props = withDefaults(defineProps<{
  columns: LineColumn[]
  rows: T[]
  /** Stays the same while a line is edited, so its fields keep their focus. */
  rowKey: (row: T, index: number) => string | number
  /** What the lines are, for a screen reader: "Rincian faktur". */
  label: string
  /** Messages by line key, then column key. */
  errors?: Record<string | number, Record<string, string | undefined> | undefined>
  /** Shown under the lines, right under the column `column` (default: the last amount). */
  totals?: { label: string, value: string, column?: string }[]
  addLabel?: string
  /** Lines that must stay: their delete button goes away. */
  least?: number
  readonly?: boolean
}>(), { errors: () => ({}), totals: () => [], addLabel: 'Tambah baris', least: 1 })

const emit = defineEmits<{ add: [], remove: [row: T, index: number] }>()
defineSlots<{
  [cell: `cell-${string}`]: (props: { row: T, index: number, field: LineField }) => any
}>()

const uid = useId()
const root = useTemplateRef<HTMLElement>('root')
const { width } = useElementSize(root)

/** Room each kind needs at least, in rem: ten billion with its cents fits an amount. */
const NEEDS = { text: 14, choice: 8.5, quantity: 8, amount: 11.5 }
const kindOf = (column: LineColumn) => column.kind ?? 'text'
const removable = computed(() => !props.readonly && props.rows.length > props.least)
const need = computed(() => props.columns.reduce((sum, column) => sum + NEEDS[kindOf(column)], props.readonly ? 1 : 4.5) * 16)
/** 0 = not measured yet (or on the server): a table, so the first paint does not fold and unfold. */
const shape = computed(() => (width.value === 0 || width.value >= need.value ? 'table' : width.value >= 480 ? 'grid' : width.value >= 290 ? 'list' : 'stack'))

const fieldId = (key: string | number, column: string) => `${uid}-${key}-${column}`
function fieldFor(key: string | number, index: number, column: LineColumn): LineField {
  const invalid = Boolean(props.errors[key]?.[column.key])
  return {
    'id': fieldId(key, column.key),
    'aria-label': `${column.label}, baris ${index + 1}`,
    ...(invalid && { 'aria-invalid': 'true' as const, 'aria-describedby': `${fieldId(key, column.key)}-error` }),
  }
}
const numeric = (column: LineColumn) => kindOf(column) === 'amount' || kindOf(column) === 'quantity'

/** Under which column a total stands: everything before it holds the name. */
function totalSpan(key?: string) {
  const at = key ? props.columns.findIndex(c => c.key === key) : props.columns.map(kindOf).lastIndexOf('amount')
  return at > 0 ? at : props.columns.length - 1
}

const focusables = 'input:not([type="hidden"]), select, textarea, button'
async function add() {
  emit('add')
  await nextTick()
  const lines = root.value?.querySelectorAll('[data-line]')
  lines?.[lines.length - 1]?.querySelector<HTMLElement>(focusables)?.focus()
}
async function remove(row: T, index: number) {
  emit('remove', row, index)
  await nextTick()
  const lines = root.value?.querySelectorAll('[data-line]')
  const next = lines?.[Math.min(index, lines.length - 1)]?.querySelector<HTMLElement>('[data-remove]') ?? root.value?.querySelector<HTMLElement>('[data-add]')
  next?.focus()
}
</script>

<template>
  <div ref="root" data-slot="line-items" :data-shape="shape" class="min-w-0 overflow-hidden rounded-control border border-border">
    <table class="w-full text-sm" :class="shape === 'table' ? 'table-fixed' : 'block'">
      <caption class="sr-only">
        {{ label }}
      </caption>
      <colgroup v-if="shape === 'table'">
        <col v-for="column in columns" :key="column.key" :style="{ width: kindOf(column) === 'text' ? undefined : `${NEEDS[kindOf(column)]}rem` }">
        <col v-if="!readonly" class="w-16">
      </colgroup>
      <thead :class="shape === 'table' ? 'bg-muted' : 'sr-only'">
        <tr>
          <th v-for="column in columns" :key="column.key" scope="col" class="h-10 px-1.5 text-xs font-semibold text-muted-foreground first:ps-3" :class="numeric(column) ? 'text-end' : 'text-start'">
            <span :class="numeric(column) ? 'pe-[calc(--spacing(3)+1px)]' : 'ps-[calc(--spacing(3)+1px)]'">{{ column.label }}</span>
          </th>
          <th v-if="!readonly" scope="col" class="px-1.5 pe-3 text-center text-xs font-semibold text-muted-foreground">
            Aksi
          </th>
        </tr>
      </thead>
      <tbody :class="shape === 'table' ? '' : 'block'">
        <tr
          v-for="(row, index) in rows"
          :key="rowKey(row, index)"
          data-line
          class="border-b border-border"
          :class="{ 'grid grid-cols-6 gap-3 p-4': shape === 'grid', 'grid grid-cols-[minmax(0,1fr)] gap-2.5 p-3': shape === 'list' || shape === 'stack' }"
        >
          <td v-if="shape !== 'table'" class="col-span-full -my-1 flex min-h-9 items-center justify-between gap-2 text-sm font-medium">
            <span>Baris {{ index + 1 }}</span>
            <Button v-if="removable" type="button" data-remove variant="ghost" size="icon" class="-me-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive pointer-coarse:size-11" :aria-label="`Hapus baris ${index + 1}`" :title="`Hapus baris ${index + 1}`" @click="remove(row, index)">
              <Trash2 aria-hidden="true" />
            </Button>
          </td>
          <td
            v-for="column in columns"
            :key="column.key"
            class="min-w-0"
            :class="shape === 'table'
              ? 'px-1.5 py-2 align-top first:ps-3'
              : shape === 'grid'
                ? cn('grid content-start gap-1.5', kindOf(column) === 'text' ? 'col-span-4' : 'col-span-2')
                : shape === 'list'
                  ? 'grid grid-cols-[5.5rem_minmax(0,1fr)] items-start gap-x-2'
                  : 'grid gap-1'"
          >
            <span v-if="shape !== 'table'" aria-hidden="true" class="text-xs leading-tight text-muted-foreground" :class="shape === 'list' && 'flex min-h-9 items-center text-sm wrap-anywhere'">{{ column.label }}</span>
            <div class="grid min-w-0 gap-1.5 [&_[data-slot=native-select-wrapper]]:w-full [&_[data-slot=select-trigger]]:w-full">
              <slot :name="`cell-${column.key}`" :row="row" :index="index" :field="fieldFor(rowKey(row, index), index, column)" />
              <p v-if="errors[rowKey(row, index)]?.[column.key]" :id="`${fieldId(rowKey(row, index), column.key)}-error`" role="alert" data-slot="field-error" class="text-xs text-destructive wrap-anywhere">
                {{ errors[rowKey(row, index)]?.[column.key] }}
              </p>
            </div>
          </td>
          <td v-if="shape === 'table' && !readonly" class="px-1.5 py-2 pe-3 text-center align-top">
            <Button v-if="removable" type="button" data-remove variant="ghost" size="icon" class="text-muted-foreground hover:bg-destructive/10 hover:text-destructive" :aria-label="`Hapus baris ${index + 1}`" :title="`Hapus baris ${index + 1}`" @click="remove(row, index)">
              <Trash2 aria-hidden="true" />
            </Button>
          </td>
        </tr>
        <tr v-if="!rows.length" :class="shape === 'table' ? '' : 'block'">
          <td :colspan="columns.length + 1" class="p-6 text-center text-muted-foreground" :class="shape === 'table' ? '' : 'block'">
            Belum ada baris.
          </td>
        </tr>
      </tbody>
    </table>

    <div v-if="!readonly" class="p-1.5" :class="totals.length ? 'border-b border-border' : ''">
      <Button type="button" data-add variant="ghost" size="sm" class="pointer-coarse:min-h-11" @click="add">
        <Plus aria-hidden="true" />{{ addLabel }}
      </Button>
    </div>

    <!-- The sum stands under the amounts it adds up: digits under digits, its name right before it. -->
    <dl v-if="totals.length" class="grid text-sm" :class="shape === 'table' ? '' : 'gap-1 p-3'">
      <div
        v-for="total in totals"
        :key="total.label"
        :class="shape === 'table' ? 'grid items-baseline py-1.5 first:pt-3 last:pb-3' : 'flex flex-wrap items-baseline justify-between gap-x-4'"
        :style="shape === 'table' ? { gridTemplateColumns: [...columns.map(c => (kindOf(c) === 'text' ? 'minmax(0,1fr)' : `${NEEDS[kindOf(c)]}rem`)), ...(readonly ? [] : ['4rem'])].join(' ') } : undefined"
      >
        <dt class="font-medium" :class="shape === 'table' && 'pe-2 text-end'" :style="shape === 'table' ? { gridColumn: `1 / span ${totalSpan(total.column)}` } : undefined">
          {{ total.label }}
        </dt>
        <dd class="font-semibold whitespace-nowrap numeric" :class="shape === 'table' ? 'pe-[calc(--spacing(4.5)+1px)] text-end' : 'ms-auto'">
          {{ total.value }}
        </dd>
      </div>
    </dl>
  </div>
</template>
