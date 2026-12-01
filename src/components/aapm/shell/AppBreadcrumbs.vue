<script setup lang="ts">
import type { Crumb } from '@/design-system/contracts'

import { Breadcrumb, BreadcrumbEllipsis, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb'

/**
 * Where am I (UI-FND-005). Built from each page's `parent`, so it matches the menu and the guard.
 * Past three levels the middle folds into "…"; long labels truncate and keep the full text in `title`.
 */
const props = defineProps<{ crumbs: Crumb[] }>()

const shown = computed(() => {
  const c = props.crumbs
  return c.length > 3 ? { first: c[0]!, hidden: c.slice(1, -2), tail: c.slice(-2) } : { first: null, hidden: [], tail: c }
})
</script>

<template>
  <Breadcrumb v-if="crumbs.length" data-slot="app-breadcrumbs" aria-label="Remah roti" class="min-w-0">
    <BreadcrumbList class="flex-nowrap">
      <template v-if="shown.first">
        <BreadcrumbItem class="min-w-0">
          <BreadcrumbLink as-child class="max-w-40 truncate">
            <RouterLink :to="shown.first.to ?? '/'" :title="shown.first.label">
              {{ shown.first.label }}
            </RouterLink>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbEllipsis :title="shown.hidden.map(c => c.label).join(' › ')" />
        </BreadcrumbItem>
        <BreadcrumbSeparator />
      </template>
      <template v-for="(crumb, i) in shown.tail" :key="`${crumb.label}-${i}`">
        <BreadcrumbItem class="min-w-0">
          <BreadcrumbLink v-if="crumb.to" as-child class="max-w-48 truncate">
            <RouterLink :to="crumb.to" :title="crumb.label">
              {{ crumb.label }}
            </RouterLink>
          </BreadcrumbLink>
          <BreadcrumbPage v-else class="max-w-64 truncate" :title="crumb.label">
            {{ crumb.label }}
          </BreadcrumbPage>
        </BreadcrumbItem>
        <BreadcrumbSeparator v-if="i < shown.tail.length - 1" />
      </template>
    </BreadcrumbList>
  </Breadcrumb>
</template>
