<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { PanelLeft } from '@lucide/vue'
import { computed, shallowRef, watch } from 'vue'

import { Button } from '@/components/ui/button'
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarProvider } from '@/components/ui/sidebar'
import { cn } from '@/lib/utils'

/**
 * The frame of every AAPM application, in any Vue app: a menu that stays, a white header that sticks, and the page between them.
 *
 * - The menu is dark beside a light page (`sidebar="theme"` follows the page). Collapsed it is a rail of icons.
 * - `focus`: a page to fill in (add, edit). The menu steps back to the rail and comes back as the user had it; opening it by hand
 *   there holds for that page only.
 * - On a phone the menu is a drawer behind the button in the header.
 */
const props = withDefaults(defineProps<{
  defaultOpen?: boolean
  focus?: boolean
  sidebar?: 'dark' | 'theme'
  /** Centre the page in a readable measure. */
  centered?: boolean
  /** Id of `<main>`, where the skip link goes. */
  mainId?: string
  mainClass?: HTMLAttributes['class']
}>(), { defaultOpen: undefined, focus: false, sidebar: 'dark', centered: false, mainId: 'konten-utama', mainClass: undefined })

defineSlots<{
  'brand'?: (props: FrameScope) => any
  'menu'?: (props: FrameScope) => any
  'sidebar-footer'?: (props: FrameScope) => any
  'header'?: () => any
  /** Between the header and the page, full width. */
  'banner'?: () => any
  'default'?: () => any
  /** After the page: bottom navigation, for example. */
  'after'?: () => any
}>()
interface FrameScope { rail: boolean, dark: boolean, panelClass: string, mobile: boolean }
const COOKIE = /(?:^|;\s*)sidebar_state=false/
/** The user's own choice, for every page that is not a form. */
const chosen = shallowRef(props.defaultOpen ?? !(typeof document !== 'undefined' && COOKIE.test(document.cookie)))
const openHere = shallowRef(false)
const open = computed(() => (props.focus ? openHere.value : chosen.value))
watch(() => props.focus, () => (openHere.value = false))
function setOpen(next: boolean) {
  if (props.focus)
    openHere.value = next
  else
    chosen.value = next
}

const dark = computed(() => props.sidebar === 'dark')
const scope = (state: string, mobile: boolean): FrameScope => ({ rail: state === 'collapsed' && !mobile, mobile, dark: dark.value, panelClass: dark.value ? 'dark' : '' })
/** A dark menu is a dark island: every token inside it takes its dark value, whatever the theme of the page. */
const island = 'dark text-sidebar-foreground [--nav-active-foreground:var(--sidebar-foreground)] [--nav-active:color-mix(in_oklab,var(--primary)_30%,transparent)]'
const toggleLabel = 'Buka atau tutup menu'
</script>

<template>
  <SidebarProvider
    v-slot="{ state, mobile, toggle }"
    data-slot="app-frame"
    :open="open"
    :persist="!focus"
    :style="{ '--sidebar-width': 'var(--layout-sidebar-width)', '--sidebar-width-icon': 'var(--layout-rail-width)' }"
    @update:open="setOpen"
  >
    <a
      :href="`#${mainId}`"
      data-slot="skip-link"
      class="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-(--z-skip) rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-(--shadow-pop) aapm-focus"
    >Lewati ke konten</a>

    <Sidebar collapsible="icon" data-slot="app-sidebar" :data-tone="sidebar" :class="cn('md:z-(--z-sidebar)', dark && island)">
      <SidebarHeader
        class="h-19 shrink-0 border-b border-sidebar-border p-0"
        :class="scope(state, mobile).rail ? 'items-center justify-center gap-0.5' : 'flex-row items-center justify-between gap-2 ps-5 pe-3'"
      >
        <slot name="brand" v-bind="scope(state, mobile)" />
        <Button v-if="!mobile" variant="ghost" size="icon" data-slot="menu-toggle" class="size-8 shrink-0 text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground" :aria-label="toggleLabel" :aria-expanded="state === 'expanded'" :title="toggleLabel" @click="toggle">
          <PanelLeft aria-hidden="true" />
        </Button>
      </SidebarHeader>
      <SidebarContent class="overscroll-contain [scrollbar-gutter:stable]">
        <slot name="menu" v-bind="scope(state, mobile)" />
      </SidebarContent>
      <SidebarFooter v-if="$slots['sidebar-footer']" class="border-t border-sidebar-border p-2">
        <slot name="sidebar-footer" v-bind="scope(state, mobile)" />
      </SidebarFooter>
    </Sidebar>

    <div data-slot="app-body" class="relative flex w-full min-w-0 flex-1 flex-col bg-background">
      <header data-slot="app-header" class="sticky top-0 z-(--z-chrome) flex h-(--topbar-height) min-w-0 shrink-0 items-center gap-2 border-b border-border bg-(--topbar-bg) px-3 sm:gap-3 sm:px-4">
        <Button variant="ghost" size="icon" data-slot="menu-button" class="-ms-1 shrink-0 md:hidden" :aria-label="toggleLabel" @click="toggle">
          <PanelLeft aria-hidden="true" />
        </Button>
        <slot name="header" />
      </header>

      <slot name="banner" />

      <main
        :id="mainId"
        tabindex="-1"
        data-slot="app-main"
        :class="cn('relative min-w-0 grow px-4 pt-3 pb-(--shell-clearance) outline-none sm:px-6 md:pb-10 lg:px-10', centered && 'mx-auto w-full max-w-[96rem]', mainClass)"
      >
        <slot />
      </main>

      <slot name="after" />
    </div>
  </SidebarProvider>
</template>
