<script setup lang="ts">
import type { NavGroup, NavParent, PermissionState } from '@/design-system/contracts'

import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import NavRow from '@/components/aapm/kit/NavRow.vue'
import NavTree from '@/components/aapm/kit/NavTree.vue'
import { Button } from '@/components/ui/button'
import { SidebarMenuSkeleton, useSidebar } from '@/components/ui/sidebar'
import { isNavParent } from '@/design-system/contracts'
import { activeHref, flattenNav, linksOf } from '@/lib/navigation'

import { wrapButtonClass } from '../work/wrap'

/**
 * The main menu (UI-FND-002). Renders the permission-filtered groups it is given: it never sees a
 * forbidden item. `collapsible` opens groups in place (NavTree); `drill` steps into a group with a back
 * row (the theme's "menu style" setting). Collapsed to the rail, groups open beside their icon.
 */
const props = withDefaults(defineProps<{
  nav: NavGroup[]
  path: string
  permissions: PermissionState
  mode?: 'collapsible' | 'drill'
  /** Class of the rail's flyouts, which hang on <body>. */
  panelClass?: string
}>(), { mode: 'collapsible', panelClass: undefined })
const emit = defineEmits<{ retry: [] }>()

const { state, isMobile } = useSidebar()
const active = computed(() => activeHref(props.path, flattenNav(props.nav)))
const rail = computed(() => state.value === 'collapsed' && !isMobile.value)

/** Drill mode: the groups that were stepped into, outermost first. */
const trail = shallowRef<NavParent[]>([])
const here = computed(() => trail.value.at(-1))
const drilling = computed(() => props.mode === 'drill' && !rail.value)
watch(() => props.nav, () => (trail.value = [])) // a role change can remove an open group
const holdsActive = (node: NavParent) => linksOf(node).some(link => link.to === active.value)
const ROW = 'flex min-h-9 w-full min-w-0 items-center gap-2.5 rounded-control px-3 py-2 text-start text-sm leading-5 font-medium text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground aapm-motion aapm-focus'
</script>

<template>
  <div data-slot="shell-sidebar" class="flex min-w-0 flex-col">
    <div v-if="permissions.status === 'loading'" aria-busy="true" class="grid gap-1 p-2">
      <span class="sr-only">Memuat menu…</span>
      <SidebarMenuSkeleton v-for="i in 6" :key="i" show-icon />
    </div>

    <template v-else>
      <div v-if="permissions.status === 'error' && !rail" role="status" class="mx-2 mt-2 grid gap-1.5 rounded-lg border border-warning/40 bg-warning-soft p-2.5 text-xs">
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

      <p v-if="!nav.length && !rail" class="px-4 py-6 text-sm text-muted-foreground">
        Belum ada menu untuk peran Anda.
      </p>

      <!-- Drill: one level at a time -->
      <nav v-if="drilling" aria-label="Menu utama" class="grid gap-3 px-2.5 py-3">
        <template v-if="here">
          <button type="button" aria-label="Kembali ke menu utama" :class="[ROW]" class="text-sidebar-foreground" @click="trail = trail.slice(0, -1)">
            <AapmIcon name="chevronLeft" :size="16" />
            <span class="min-w-0 wrap-anywhere">{{ here.label }}</span>
          </button>
          <hr class="border-sidebar-border">
        </template>
        <div v-for="(group, i) in here ? [{ label: '', items: here.children }] : nav" :key="group.label || i">
          <p v-if="group.label" class="px-3 pt-1 pb-1.5 text-xs font-medium text-muted-foreground">
            {{ group.label }}
          </p>
          <ul class="grid grid-cols-[minmax(0,1fr)] gap-0.5">
            <li v-for="node in group.items" :key="isNavParent(node) ? `g:${node.label}` : node.to">
              <button v-if="isNavParent(node)" type="button" :class="[ROW, holdsActive(node) && 'font-semibold text-sidebar-foreground']" @click="trail = [...trail, node]">
                <AapmIcon v-if="node.icon" :name="node.icon" :size="18" />
                <span class="min-w-0 flex-1 wrap-anywhere">{{ node.label }}</span>
                <AapmIcon name="chevronRight" :size="16" class="opacity-60" />
              </button>
              <NavRow v-else :link="node" :active="node.to === active">
                <template #icon>
                  <AapmIcon v-if="node.icon" :name="node.icon" :size="18" />
                </template>
              </NavRow>
            </li>
          </ul>
        </div>
      </nav>

      <NavTree v-else-if="nav.length" :groups="nav" :current="active" :rail="rail" :panel-class="panelClass">
        <template #icon="{ node }">
          <AapmIcon v-if="node.icon" :name="(node.icon as NonNullable<NavParent['icon']>)" :size="rail ? 20 : 18" class="shrink-0" />
        </template>
      </NavTree>
    </template>
  </div>
</template>
