<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { ChevronRight } from '@lucide/vue'
import { computed, nextTick, useTemplateRef, watch } from 'vue'

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

import type { NavTreeNode, NavTreeParent } from './nav'

import { holdsPage, isParent, useFlyout } from './nav'
import NavRow from './NavRow.vue'

/**
 * A group of the collapsed menu: it opens beside its icon, and a group inside it opens beside that. Under the pointer it opens
 * without taking the focus; from the keyboard (Enter, Space, arrow right) the first page gets it, and Escape or arrow left gives it back.
 */
const props = withDefaults(defineProps<{
  node: NavTreeParent
  current?: string
  /** For the panel, which hangs on <body>: `dark` beside a dark menu. */
  panelClass?: HTMLAttributes['class']
  /** Inside another flyout the trigger is a row with the name; on the rail it is the icon alone. */
  nested?: boolean
}>(), { current: undefined, panelClass: undefined })
defineSlots<{ icon?: (props: { node: NavTreeNode }) => any }>()

const flyout = useFlyout()
const open = computed(() => flyout.isOpen())
const holds = computed(() => holdsPage(props.node, props.current))
const list = useTemplateRef<HTMLUListElement>('list')
const trigger = useTemplateRef<HTMLButtonElement>('trigger')

// The focus goes back to the trigger only if it was in the panel: a flyout that closes behind the pointer leaves it where it is.
let giveBack = false
watch(open, (now) => {
  if (!now)
    giveBack = Boolean(list.value?.contains(document.activeElement))
}, { flush: 'sync' })

function settleFocus(event: Event) {
  if (!giveBack)
    event.preventDefault()
}

/** A click on a group the pointer has just opened keeps it open. */
function hold(event: MouseEvent) {
  if (!open.value || !flyout.byPointer.value)
    return
  flyout.byPointer.value = false
  event.stopImmediatePropagation()
}
async function enter() {
  flyout.set(true)
  await nextTick()
  requestAnimationFrame(() => list.value?.querySelector<HTMLElement>('a, button')?.focus())
}
function step(event: KeyboardEvent) {
  const rows = [...(list.value?.querySelectorAll<HTMLElement>(':scope > li > :is(a, button)') ?? [])]
  const at = rows.indexOf(document.activeElement as HTMLElement)
  const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: rows.length - 1 }[event.key]
  if (event.key === 'ArrowLeft') {
    flyout.set(false)
    trigger.value?.focus()
  }
  else if (to === undefined || at < 0) {
    return
  }
  else {
    rows[(to + rows.length) % rows.length]?.focus()
  }
  event.preventDefault()
  event.stopPropagation()
}
</script>

<template>
  <Popover :open="open" @update:open="flyout.set">
    <PopoverTrigger as-child>
      <button
        ref="trigger"
        type="button"
        data-slot="nav-flyout-trigger"
        :data-active="holds || undefined"
        :aria-label="nested ? undefined : node.label"
        :class="cn(
          'rounded-control text-sm font-medium text-muted-foreground aapm-motion aapm-focus hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground',
          nested
            ? 'flex min-h-9 w-full min-w-0 items-center gap-2.5 px-2.5 py-1.5 text-start leading-5 data-active:font-semibold data-active:text-sidebar-foreground'
            : 'grid size-11 place-items-center data-active:bg-(--nav-active) data-active:text-(--nav-active-foreground) data-active:[&_svg]:text-(--nav-active-icon)',
        )"
        @pointerenter="flyout.onTriggerEnter"
        @pointerleave="flyout.onLeave"
        @click.capture="hold"
        @keydown.right.prevent="enter"
        @keydown.enter.prevent="enter"
        @keydown.space.prevent="enter"
      >
        <template v-if="nested">
          <span class="min-w-0 flex-1 wrap-anywhere">{{ node.label }}</span>
          <ChevronRight class="size-4 shrink-0 opacity-60" aria-hidden="true" />
        </template>
        <slot v-else name="icon" :node="node" />
      </button>
    </PopoverTrigger>
    <PopoverContent
      side="right"
      align="start"
      :side-offset="nested ? 10 : 14"
      :align-offset="nested ? -6 : 0"
      :collision-padding="12"
      :aria-label="node.label"
      :class="cn('max-h-[min(36rem,calc(100dvh-1.5rem))] w-60 max-w-[calc(100vw-6rem)] overflow-y-auto rounded-panel p-1.5', props.panelClass)"
      @open-auto-focus.prevent
      @close-auto-focus="settleFocus"
      @pointerenter="flyout.onEnter"
      @pointerleave="flyout.onLeave"
      @keydown="step"
    >
      <p v-if="!nested" class="px-2.5 pt-1 pb-1.5 text-xs font-medium text-muted-foreground">
        {{ node.label }}
      </p>
      <ul ref="list" class="grid grid-cols-[minmax(0,1fr)] gap-0.5">
        <li v-for="child in node.children" :key="isParent(child) ? `g:${child.label}` : child.to" class="min-w-0">
          <NavFlyout v-if="isParent(child)" :node="child" :current="current" :panel-class="props.panelClass" nested />
          <NavRow v-else :link="child" :active="child.to === current" class="px-2.5 py-1.5" />
        </li>
      </ul>
    </PopoverContent>
  </Popover>
</template>
