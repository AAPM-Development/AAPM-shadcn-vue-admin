<script setup lang="ts">
import { bucket } from '@/lib/chart-geometry'
import { formatNumber } from '@/lib/format-id'

import ChartTooltip from './chart-tooltip.vue'
import { useChartInView } from './use-chart-inview'

const props = withDefaults(defineProps<{
  rows: string[]
  cols: string[]
  /** values[row][col] */
  values: number[][]
  /** Ascending thresholds → sequential steps --seq-1…--seq-5. Below the first = --seq-0. */
  thresholds: number[]
  format?: (n: number) => string
  unit?: string
  label: string
  /** `good`: more is better (green ramp). `bad`: more is worse — mortality, rejects (red ramp). */
  ramp?: 'good' | 'bad'
}>(), {
  ramp: 'good',
  format: (n: number) => formatNumber(n, 2),
  unit: '',
})

const root = useTemplateRef<HTMLElement>('root')
useChartInView(root)
const hover = shallowRef<{ r: number, c: number, x: number, y: number } | null>(null)

const valueAt = (r: number, c: number) => props.values[r]?.[c] ?? 0
function step(v: number) {
  const n = Math.min(5, bucket(v, props.thresholds))
  return n === 0 ? 'var(--seq-0)' : `var(--seq-${props.ramp === 'bad' ? 'bad-' : ''}${n})`
}

function show(event: Event, r: number, c: number) {
  const box = root.value?.getBoundingClientRect()
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  if (box)
    hover.value = { r, c, x: rect.left - box.left + rect.width / 2, y: rect.top - box.top }
}

/** One Tab stop for the whole grid; the arrow keys move it (WAI-ARIA grid). */
const stop = shallowRef({ r: 0, c: 0 })
const active = computed(() => ({ r: Math.min(stop.value.r, props.rows.length - 1), c: Math.min(stop.value.c, props.cols.length - 1) }))
function focusCell(event: FocusEvent, r: number, c: number) {
  stop.value = { r, c }
  show(event, r, c)
}
function navigate(event: KeyboardEvent) {
  const last = { r: props.rows.length - 1, c: props.cols.length - 1 }
  const { r, c } = active.value
  const to = {
    ArrowLeft: { r, c: c - 1 },
    ArrowRight: { r, c: c + 1 },
    ArrowUp: { r: r - 1, c },
    ArrowDown: { r: r + 1, c },
    Home: { r: event.ctrlKey ? 0 : r, c: 0 },
    End: { r: event.ctrlKey ? last.r : r, c: last.c },
  }[event.key]
  if (!to)
    return
  event.preventDefault()
  const row = Math.min(last.r, Math.max(0, to.r))
  const col = Math.min(last.c, Math.max(0, to.c))
  root.value?.querySelectorAll<HTMLElement>('[data-aapm-cell]')[row * props.cols.length + col]?.focus()
}

const legend = computed(() => [
  { color: 'var(--seq-0)', label: `< ${props.format(props.thresholds[0] ?? 0)}` },
  ...props.thresholds.map((t, i) => ({ color: `var(--seq-${props.ramp === 'bad' ? 'bad-' : ''}${Math.min(5, i + 1)})`, label: `≥ ${props.format(t)}` })),
])
</script>

<template>
  <div ref="root" class="relative grid gap-3">
    <div class="min-w-0">
      <div
        class="grid gap-[2px] text-xs"
        :style="{ gridTemplateColumns: `minmax(0, max-content) repeat(${cols.length}, minmax(0, 1fr))` }"
        role="grid" :aria-label="label"
        @keydown="navigate"
      >
        <!-- Rows are for assistive technology only: display: contents leaves the cells on the one CSS grid. -->
        <div role="row" class="contents">
          <div role="columnheader">
            <span class="sr-only">Baris</span>
          </div>
          <div v-for="(col, c) in cols" :key="col" role="columnheader" data-aapm-axis-label :data-active="hover?.c === c || undefined" :title="col" class="min-w-0 truncate pb-1 text-center text-micro text-muted-foreground numeric">
            {{ col }}
          </div>
        </div>
        <div v-for="(row, r) in rows" :key="row" role="row" class="contents">
          <div role="rowheader" data-aapm-axis-label :data-active="hover?.r === r || undefined" :title="row" class="flex min-w-0 max-w-[7.5rem] items-center pr-2 font-medium text-foreground/80">
            <span class="truncate">{{ row }}</span>
          </div>
          <div
            v-for="(col, c) in cols" :key="col"
            role="gridcell" :tabindex="active.r === r && active.c === c ? 0 : -1"
            data-aapm-cell
            :data-cross="hover && (hover.r === r || hover.c === c) && !(hover.r === r && hover.c === c) ? '' : undefined"
            class="relative h-7 rounded-[4px] aapm-focus"
            :style="{ 'background': step(valueAt(r, c)), '--aapm-d': Math.min(r + c, 40) }"
            :aria-label="`${row}, ${col}: ${format(valueAt(r, c))} ${unit}`.trim()"
            @pointerenter="show($event, r, c)" @pointerleave="hover = null"
            @focus="focusCell($event, r, c)" @blur="hover = null"
          />
        </div>
      </div>
    </div>
    <ChartTooltip v-if="hover" :x="hover.x" :y="hover.y" :visible="!!hover">
      <div class="text-muted-foreground">
        {{ rows[hover.r] }} · {{ cols[hover.c] }}
      </div>
      <div class="font-semibold numeric">
        {{ format(valueAt(hover.r, hover.c)) }} {{ unit }}
      </div>
    </ChartTooltip>
    <div class="flex flex-wrap items-center gap-3 text-micro text-muted-foreground">
      <span class="eyebrow">Skala</span>
      <span v-for="item in legend" :key="item.label" class="flex items-center gap-1.5">
        <span class="size-3 rounded-[3px] border border-border/60" :style="{ background: item.color }" />
        <span class="numeric">{{ item.label }}</span>
      </span>
    </div>
  </div>
</template>
