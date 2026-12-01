<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

/**
 * Tabs that live in the address (UI-FND-008): `?tab=` holds the open tab, so back/forward move
 * between tabs and a shared link opens the right one. An unknown value falls back to the first
 * tab and replaces the address instead of adding a history step. Each tab's content is a slot
 * named after its value.
 */
const props = withDefaults(defineProps<{
  items: { value: string, label: string, badge?: string }[]
  param?: string
  label?: string
}>(), { param: 'tab', label: 'Tab halaman' })

const route = useRoute()
const router = useRouter()

const requested = computed(() => {
  const q = route.query[props.param]
  return typeof q === 'string' ? q : undefined
})
const current = computed(() => (props.items.some(i => i.value === requested.value) ? requested.value! : props.items[0]?.value ?? ''))

watch(requested, (value) => {
  if (value !== undefined && value !== current.value)
    router.replace({ query: { ...route.query, [props.param]: current.value } })
}, { immediate: true })

function select(value: string | number) {
  if (value !== current.value)
    router.push({ query: { ...route.query, [props.param]: String(value) } })
}
</script>

<template>
  <Tabs data-slot="route-tabs" :model-value="current" class="min-w-0" @update:model-value="select">
    <div class="-mx-1 min-w-0 overflow-x-auto px-1 pb-1 [contain:inline-size] [scrollbar-width:thin]">
      <TabsList :aria-label="label" class="justify-start">
        <TabsTrigger v-for="item in items" :key="item.value" :value="item.value" class="gap-1.5">
          {{ item.label }}
          <span v-if="item.badge" class="numeric rounded-full bg-muted px-1.5 text-micro text-muted-foreground">{{ item.badge }}</span>
        </TabsTrigger>
      </TabsList>
    </div>
    <TabsContent v-for="item in items" :key="item.value" :value="item.value" class="min-w-0 pt-3">
      <slot :name="item.value" />
    </TabsContent>
  </Tabs>
</template>
