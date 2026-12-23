<script setup lang="ts">
import { ChevronRight } from '@lucide/vue'
import { computed, shallowRef, watch } from 'vue'

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { cn } from '@/lib/utils'

import type { NavTreeNode } from './nav'

import { holdsPage, isParent } from './nav'
import NavRow from './NavRow.vue'

/**
 * An entry of the open menu, at any depth. A group opens in place and stays as the user left it; the group that holds the open page
 * opens by itself, also when that page was reached another way (a link, the search).
 */
const props = withDefaults(defineProps<{ node: NavTreeNode, current?: string, depth?: number }>(), { current: undefined, depth: 0 })
defineSlots<{ icon?: (props: { node: NavTreeNode }) => any }>()

const holds = computed(() => holdsPage(props.node, props.current))
const open = shallowRef(holds.value)
watch(holds, (now) => {
  if (now)
    open.value = true
})
</script>

<template>
  <NavRow v-if="!isParent(node)" :link="node" :active="holds" :class="depth > 0 && 'min-h-8 px-2.5 py-1.5'">
    <template #icon>
      <slot v-if="depth === 0" name="icon" :node="node" />
    </template>
  </NavRow>

  <Collapsible v-else v-model:open="open" class="group/branch">
    <CollapsibleTrigger as-child>
      <button
        type="button"
        data-slot="nav-group"
        :class="cn(
          'flex min-h-9 w-full min-w-0 items-center gap-2.5 rounded-control px-3 py-2 text-start text-sm leading-5 font-medium text-muted-foreground aapm-motion aapm-focus',
          'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
          depth > 0 && 'min-h-8 px-2.5 py-1.5',
          holds && 'font-semibold text-sidebar-foreground',
        )"
      >
        <slot v-if="depth === 0" name="icon" :node="node" />
        <span class="min-w-0 flex-1 wrap-anywhere">{{ node.label }}</span>
        <ChevronRight class="size-4 shrink-0 opacity-60 aapm-motion" :class="open && 'rotate-90'" aria-hidden="true" />
      </button>
    </CollapsibleTrigger>
    <CollapsibleContent>
      <ul class="my-0.5 grid grid-cols-[minmax(0,1fr)] gap-0.5 border-s border-sidebar-border ps-2" :class="depth === 0 ? 'ms-5' : 'ms-3'">
        <li v-for="child in node.children" :key="isParent(child) ? `g:${child.label}` : child.to" class="min-w-0">
          <NavBranch :node="child" :current="current" :depth="depth + 1" />
        </li>
      </ul>
    </CollapsibleContent>
  </Collapsible>
</template>
