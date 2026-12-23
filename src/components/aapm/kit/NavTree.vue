<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { watch } from 'vue'

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

import type { NavTreeGroup, NavTreeNode } from './nav'

import { isParent, provideFlyouts, useAppLink } from './nav'
import NavBranch from './NavBranch.vue'
import NavFlyout from './NavFlyout.vue'

/**
 * The main menu: groups of pages at any depth, open as a tree or collapsed to a rail of icons whose groups open beside them.
 * It draws what it is given: leave out what the user may not open.
 */
const props = withDefaults(defineProps<{
  groups: NavTreeGroup[]
  /** `to` of the page that is open (see `activeHref`). */
  current?: string
  /** Icons only. */
  rail?: boolean
  /** Class of the flyout panels, which hang on <body>: `dark` beside a dark menu. */
  panelClass?: HTMLAttributes['class']
  label?: string
}>(), { current: undefined, panelClass: undefined, label: 'Menu utama' })
defineSlots<{ icon?: (props: { node: NavTreeNode }) => any }>()

const appLink = useAppLink()
const { close } = provideFlyouts()
watch(() => [props.current, props.rail], close)

const drawable = (icon: unknown) => typeof icon === 'object' || typeof icon === 'function'
</script>

<template>
  <nav :aria-label="label" data-slot="nav-tree" class="flex min-w-0 flex-col gap-3 py-3" :class="rail ? 'items-center px-3' : 'px-2.5'">
    <div v-for="(group, i) in groups" :key="group.label ?? i" class="w-full min-w-0">
      <p v-if="group.label && !rail" class="px-3 pt-1 pb-1.5 text-xs font-medium text-muted-foreground">
        {{ group.label }}
      </p>
      <hr v-else-if="rail && i > 0" class="mb-3 border-sidebar-border">
      <ul class="grid gap-0.5" :class="rail ? 'justify-items-center gap-1' : 'grid-cols-[minmax(0,1fr)]'">
        <li v-for="node in group.items" :key="isParent(node) ? `g:${node.label}` : node.to" class="min-w-0">
          <template v-if="rail">
            <NavFlyout v-if="isParent(node)" :node="node" :current="current" :panel-class="panelClass">
              <template #icon>
                <slot name="icon" :node="node">
                  <component :is="node.icon" v-if="drawable(node.icon)" class="size-5" aria-hidden="true" />
                  <span v-else aria-hidden="true">{{ node.label.slice(0, 1) }}</span>
                </slot>
              </template>
            </NavFlyout>
            <TooltipProvider v-else :delay-duration="150">
              <Tooltip>
                <TooltipTrigger as-child>
                  <component
                    :is="node.external ? 'a' : appLink.is"
                    v-bind="node.external ? { href: node.to, target: '_blank', rel: 'noopener noreferrer' } : appLink.to(node.to)"
                    data-slot="nav-link"
                    :data-active="node.to === current || undefined"
                    :aria-current="node.to === current ? 'page' : undefined"
                    :aria-label="node.external ? `${node.label} (membuka tab baru)` : node.label"
                    class="grid size-11 place-items-center rounded-control text-muted-foreground aapm-motion aapm-focus hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-active:bg-(--nav-active) data-active:text-(--nav-active-foreground) data-active:[&_svg]:text-(--nav-active-icon)"
                  >
                    <slot name="icon" :node="node">
                      <component :is="node.icon" v-if="drawable(node.icon)" class="size-5" aria-hidden="true" />
                      <span v-else aria-hidden="true">{{ node.label.slice(0, 1) }}</span>
                    </slot>
                  </component>
                </TooltipTrigger>
                <TooltipContent side="right" :side-offset="10">
                  {{ node.label }}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </template>
          <NavBranch v-else :node="node" :current="current">
            <template #icon="scope">
              <slot name="icon" :node="scope.node">
                <component :is="scope.node.icon" v-if="drawable(scope.node.icon)" class="size-4.5 shrink-0" aria-hidden="true" />
              </slot>
            </template>
          </NavBranch>
        </li>
      </ul>
    </div>
  </nav>
</template>
