<script setup lang="ts">
import BrandBumper from '@/components/aapm/brand-bumper.vue'

import type { SubmitRow } from './submit-preview'

const props = defineProps<{
  rows: SubmitRow[]
  id?: string
}>()

// The first eight characters find the record; the full id stays out of the toast.
const shortId = computed(() => props.id?.slice(0, 8))
</script>

<template>
  <article
    data-slot="submit-preview"
    class="w-[min(21rem,calc(100vw-2rem))] overflow-hidden rounded-card border border-border bg-popover text-popover-foreground shadow-(--shadow-pop)"
  >
    <BrandBumper size="toast" words="Pratinjau data" />
    <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 gap-y-1.5 px-3.5 py-2.5 text-sm">
      <template v-for="row in rows" :key="row.label">
        <dt class="text-muted-foreground">
          {{ row.label }}
        </dt>
        <dd class="min-w-0 font-medium wrap-anywhere">
          {{ row.value }}
        </dd>
      </template>
    </dl>
    <footer class="flex items-center justify-between gap-3 border-t border-border px-3.5 py-1.5 text-xs text-muted-foreground">
      <span>Belum disimpan ke server.</span>
      <span v-if="shortId" class="numeric font-mono">ID {{ shortId }}</span>
    </footer>
  </article>
</template>
