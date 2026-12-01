<script setup lang="ts">
import { Motion } from 'motion-v'

import type { NavLink } from '@/design-system/contracts'

import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import { SidebarMenuBadge, SidebarMenuButton, SidebarMenuSubButton } from '@/components/ui/sidebar'

import { activePillTransition } from './motion'

/**
 * One menu link. The active item carries a single shared pill (motion layoutId) that glides to the
 * new item when the route changes; external links open in a new tab and say so.
 */
const props = defineProps<{ link: NavLink, active?: boolean, sub?: boolean }>()
</script>

<template>
  <component
    :is="props.sub ? SidebarMenuSubButton : SidebarMenuButton"
    as-child
    data-slot="shell-nav-link"
    :is-active="active"
    v-bind="props.sub ? {} : { tooltip: link.label }"
  >
    <a v-if="link.external" :href="link.to" target="_blank" rel="noopener noreferrer" class="flex min-w-0 items-center gap-2">
      <AapmIcon v-if="link.icon" :name="link.icon" />
      <span class="min-w-0 truncate">{{ link.label }}</span>
      <AapmIcon name="external" :size="14" class="ml-auto shrink-0 opacity-60" />
      <span class="sr-only">(membuka tab baru)</span>
    </a>
    <RouterLink
      v-else
      :to="link.to"
      :aria-current="active ? 'page' : undefined"
      class="relative isolate flex min-w-0 items-center gap-2 data-[active=true]:bg-transparent"
    >
      <Motion
        v-if="active"
        layout-id="aapm-sidebar-active"
        class="absolute inset-0 -z-10 rounded-control bg-(--nav-active) ring-1 ring-(--nav-active-indicator)/20 ring-inset"
        :transition="activePillTransition()"
        aria-hidden="true"
      />
      <AapmIcon v-if="link.icon" :name="link.icon" />
      <span class="min-w-0 truncate">{{ link.label }}</span>
    </RouterLink>
  </component>
  <SidebarMenuBadge v-if="link.badge && !props.sub" class="numeric">
    {{ link.badge }}
  </SidebarMenuBadge>
</template>
