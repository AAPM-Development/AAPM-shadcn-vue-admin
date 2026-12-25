<script setup lang="ts">
import { useResizeObserver } from '@vueuse/core'

/**
 * A plain `<Table>` that may be wider or taller than its place. The region scrolls instead of the shadcn table
 * container (see `data-aapm-table-region` in index.css), carries a name, and takes a Tab stop only while there is
 * something to scroll (WCAG 2.1.1). `DataTable` has its own.
 */
defineProps<{ label: string }>()

const region = useTemplateRef<HTMLElement>('region')
const scrolls = shallowRef(false)
function measure() {
  const el = region.value
  scrolls.value = !!el && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)
}
// The table too: a card that was off screen (content-visibility) gets its real size without the region changing.
useResizeObserver(() => [region.value, region.value?.querySelector('table') as HTMLElement | null], measure)
onUpdated(measure)
onMounted(() => nextTick(measure))
</script>

<template>
  <div ref="region" data-aapm-table-region role="region" :aria-label="label" :tabindex="scrolls ? 0 : undefined" class="overflow-auto aapm-focus">
    <slot />
  </div>
</template>
