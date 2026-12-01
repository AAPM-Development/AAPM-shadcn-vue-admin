<script setup lang="ts">
import type { NavGroup, NavNode, NavParent, PermissionState } from '@/design-system/contracts'

import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarMenuSkeleton, SidebarMenuSub, SidebarMenuSubItem, SidebarSeparator, useSidebar } from '@/components/ui/sidebar'
import { isNavParent } from '@/design-system/contracts'
import { activeHref, flattenNav } from '@/lib/navigation'

import { wrapButtonClass } from '../work/wrap'
import ShellNavLink from './ShellNavLink.vue'

/**
 * The main menu (UI-FND-002). Renders the permission-filtered groups it is given — it never sees a
 * forbidden item. `collapsible` opens parents in place; `drill` steps into a parent with a back
 * row (the theme's "menu style" setting). Collapsed to icons, parents open as a side menu.
 */
const props = withDefaults(defineProps<{
  nav: NavGroup[]
  path: string
  permissions: PermissionState
  mode?: 'collapsible' | 'drill'
}>(), { mode: 'collapsible' })
const emit = defineEmits<{ retry: [] }>()

const { state, isMobile } = useSidebar()
const active = computed(() => activeHref(props.path, flattenNav(props.nav)))
const holdsActive = (node: NavNode) => (isNavParent(node) ? node.children.some(c => c.to === active.value) : node.to === active.value)
const iconOnly = computed(() => state.value === 'collapsed' && !isMobile.value)

const drilled = shallowRef<NavParent | null>(null)
watch(() => props.nav, () => {
  // A role change can remove the open parent.
  if (drilled.value && !props.nav.some(g => g.items.some(n => isNavParent(n) && n.label === drilled.value!.label)))
    drilled.value = null
})
</script>

<template>
  <nav aria-label="Menu utama" data-slot="shell-sidebar" class="flex min-w-0 flex-col">
    <div v-if="permissions.status === 'loading'" aria-busy="true" class="grid gap-1 p-2">
      <span class="sr-only">Memuat menu…</span>
      <SidebarMenuSkeleton v-for="i in 6" :key="i" show-icon />
    </div>

    <template v-else>
      <div v-if="permissions.status === 'error'" role="status" class="mx-2 mt-2 grid gap-1.5 rounded-lg border border-warning/40 bg-warning-soft p-2.5 text-xs group-data-[collapsible=icon]:hidden">
        <p class="font-medium text-foreground">
          Menu belum lengkap
        </p>
        <p class="text-muted-foreground">
          Sebagian menu butuh izin yang belum termuat.
        </p>
        <Button size="xs" variant="outline" class="justify-self-start" :class="[wrapButtonClass('xs')]" @click="emit('retry')">
          Coba lagi
        </Button>
      </div>

      <p v-if="!nav.length" class="px-4 py-6 text-sm text-muted-foreground group-data-[collapsible=icon]:hidden">
        Belum ada menu untuk peran Anda.
      </p>

      <!-- Drill mode, inside a parent -->
      <SidebarGroup v-if="mode === 'drill' && drilled && !iconOnly">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton aria-label="Kembali ke menu utama" class="font-medium" @click="drilled = null">
              <AapmIcon name="chevronLeft" />
              <span class="min-w-0 truncate">{{ drilled.label }}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarSeparator class="mx-0 my-1" />
          <SidebarMenuItem v-for="child in drilled.children" :key="child.to">
            <ShellNavLink :link="child" :active="child.to === active" />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroup>

      <template v-else>
        <SidebarGroup v-for="group in nav" :key="group.label">
          <SidebarGroupLabel>{{ group.label }}</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem v-for="node in group.items" :key="node.label">
              <ShellNavLink v-if="!isNavParent(node)" :link="node" :active="node.to === active" />

              <!-- Collapsed to icons: the parent opens as a side menu -->
              <DropdownMenu v-else-if="iconOnly">
                <DropdownMenuTrigger as-child>
                  <SidebarMenuButton :tooltip="node.label" :is-active="holdsActive(node)">
                    <AapmIcon v-if="node.icon" :name="node.icon" />
                    <span>{{ node.label }}</span>
                  </SidebarMenuButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" side="right" class="min-w-48">
                  <DropdownMenuLabel>{{ node.label }}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem v-for="child in node.children" :key="child.to" as-child>
                    <RouterLink :to="child.to" :aria-current="child.to === active ? 'page' : undefined" class="wrap-anywhere">
                      {{ child.label }}
                    </RouterLink>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <!-- Drill mode: step into the parent -->
              <SidebarMenuButton v-else-if="mode === 'drill'" :tooltip="node.label" :is-active="holdsActive(node)" @click="drilled = node">
                <AapmIcon v-if="node.icon" :name="node.icon" />
                <span class="min-w-0 truncate">{{ node.label }}</span>
                <AapmIcon name="chevronRight" class="ml-auto opacity-60" />
              </SidebarMenuButton>

              <!-- Collapsible: opens in place, already open when it holds the current page -->
              <Collapsible v-else :default-open="holdsActive(node)" class="group/collapsible">
                <CollapsibleTrigger as-child>
                  <SidebarMenuButton :tooltip="node.label">
                    <AapmIcon v-if="node.icon" :name="node.icon" />
                    <span class="min-w-0 truncate">{{ node.label }}</span>
                    <AapmIcon name="chevronRight" class="ml-auto opacity-60 aapm-motion group-data-[state=open]/collapsible:rotate-90" />
                  </SidebarMenuButton>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <SidebarMenuSub>
                    <SidebarMenuSubItem v-for="child in node.children" :key="child.to">
                      <ShellNavLink :link="child" :active="child.to === active" sub />
                    </SidebarMenuSubItem>
                  </SidebarMenuSub>
                </CollapsibleContent>
              </Collapsible>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </template>
    </template>
  </nav>
</template>
