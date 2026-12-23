<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { ExternalLink } from '@lucide/vue'

import { cn } from '@/lib/utils'

import type { NavTreeLink } from './nav'

import { useAppLink } from './nav'

/** One page in the menu. The page that is open is the only filled row: one "you are here". */
defineProps<{ link: NavTreeLink, active?: boolean, class?: HTMLAttributes['class'] }>()
defineSlots<{ icon?: () => any }>()

const appLink = useAppLink()
</script>

<template>
  <component
    :is="link.external ? 'a' : appLink.is"
    v-bind="link.external ? { href: link.to, target: '_blank', rel: 'noopener noreferrer' } : appLink.to(link.to)"
    data-slot="nav-link"
    :data-active="active || undefined"
    :aria-current="active ? 'page' : undefined"
    :class="cn(
      'flex min-h-9 w-full min-w-0 items-center gap-2.5 rounded-control px-3 py-2 text-start text-sm leading-5 font-medium text-muted-foreground aapm-motion aapm-focus',
      'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
      'data-active:bg-(--nav-active) data-active:text-(--nav-active-foreground) data-active:ring-1 data-active:ring-(--nav-active-indicator)/20 data-active:ring-inset data-active:[&_svg]:text-(--nav-active-icon)',
      $props.class,
    )"
  >
    <slot name="icon" />
    <span class="min-w-0 flex-1 wrap-anywhere">{{ link.label }}</span>
    <span v-if="link.badge" class="shrink-0 rounded-full bg-sidebar-accent px-1.5 text-xs text-sidebar-accent-foreground numeric">{{ link.badge }}</span>
    <template v-if="link.external">
      <ExternalLink class="size-3.5 shrink-0 opacity-60" aria-hidden="true" />
      <span class="sr-only">(membuka tab baru)</span>
    </template>
  </component>
</template>
