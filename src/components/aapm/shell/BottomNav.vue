<script setup lang="ts">
import { Motion } from 'motion-v'

import type { NavLink } from '@/design-system/contracts'

import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { activeHref } from '@/lib/navigation'

import { activePillTransition } from './motion'

/**
 * Phone navigation (UI-FND-013) for field staff: a floating island over the safe area with the
 * role's own destinations (≤ 5, the fifth slot turns into "Lainnya"). It steps aside while the
 * on-screen keyboard is open so it never covers the field being typed in.
 */
const props = withDefaults(defineProps<{
  items: NavLink[]
  overflow: NavLink[]
  path: string
  /** Fixed over the safe area on phones (the app). `false` renders it in place, at any width (demos). */
  floating?: boolean
}>(), { floating: true })

const active = computed(() => activeHref(props.path, [...props.items, ...props.overflow]))
const overflowActive = computed(() => props.overflow.some(l => l.to === active.value))
const sheetOpen = shallowRef(false)
watch(() => props.path, () => (sheetOpen.value = false))

const keyboardOpen = shallowRef(false)
function measure() {
  const vv = window.visualViewport
  keyboardOpen.value = props.floating && !!vv && window.innerHeight - vv.height > 150
}
onMounted(() => {
  measure()
  window.visualViewport?.addEventListener('resize', measure)
})
onBeforeUnmount(() => window.visualViewport?.removeEventListener('resize', measure))
</script>

<template>
  <nav
    v-if="items.length || overflow.length"
    aria-label="Navigasi bawah"
    data-slot="bottom-nav"
    :aria-hidden="keyboardOpen ? 'true' : undefined"
    :inert="keyboardOpen || undefined"
    class="aapm-reveal motion-reduce:transition-none"
    :class="[
      floating ? 'fixed inset-x-3 bottom-(--shell-island-inset) z-(--z-chrome) md:hidden' : 'relative',
      keyboardOpen ? 'pointer-events-none translate-y-(--shell-island-hide) opacity-0' : '',
    ]"
  >
    <!-- Double bezel: a frosted tray (outer) holding the item core (inner) -->
    <div class="rounded-island bg-background/70 p-1 shadow-(--shadow-pop) ring-1 ring-border/60 backdrop-blur-xl">
      <ul class="grid auto-cols-[minmax(0,1fr)] grid-flow-col gap-0.5 rounded-island-core">
        <li v-for="link in items" :key="link.to" class="min-w-0">
          <RouterLink
            :to="link.to"
            :aria-current="link.to === active ? 'page' : undefined"
            class="relative isolate flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-island-item px-1 text-micro font-medium text-muted-foreground aapm-motion aapm-focus aapm-press aria-[current=page]:text-foreground [&[aria-current=page]_svg]:text-primary"
          >
            <Motion
              v-if="link.to === active"
              layout-id="aapm-bottom-nav-active"
              class="absolute inset-0 -z-10 rounded-island-item bg-primary/10"
              :transition="activePillTransition()"
              aria-hidden="true"
            />
            <AapmIcon v-if="link.icon" :name="link.icon" :size="20" />
            <span class="max-w-full truncate">{{ link.label }}</span>
          </RouterLink>
        </li>
        <li v-if="overflow.length" class="min-w-0">
          <Sheet v-model:open="sheetOpen">
            <SheetTrigger as-child>
              <button
                type="button"
                data-slot="bottom-nav-more"
                class="relative isolate flex min-h-14 w-full flex-col items-center justify-center gap-0.5 rounded-island-item px-1 text-micro font-medium text-muted-foreground aapm-motion aapm-focus aapm-press"
                :class="overflowActive ? 'text-foreground [&_svg]:text-primary' : ''"
              >
                <AapmIcon name="more" :size="20" />
                <span>Lainnya</span>
              </button>
            </SheetTrigger>
            <SheetContent side="bottom" class="max-h-[80dvh] rounded-t-island pb-(--shell-sheet-inset)">
              <SheetHeader>
                <SheetTitle>Menu lainnya</SheetTitle>
                <SheetDescription>Halaman yang tidak muat di navigasi bawah.</SheetDescription>
              </SheetHeader>
              <ul class="grid gap-1 overflow-y-auto px-4">
                <li v-for="link in overflow" :key="link.to">
                  <RouterLink
                    :to="link.to"
                    :aria-current="link.to === active ? 'page' : undefined"
                    class="flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm wrap-anywhere hover:bg-muted aapm-motion aapm-focus aria-[current=page]:bg-primary/10 aria-[current=page]:font-medium aria-[current=page]:text-foreground"
                  >
                    <AapmIcon v-if="link.icon" :name="link.icon" :size="18" />
                    {{ link.label }}
                  </RouterLink>
                </li>
              </ul>
            </SheetContent>
          </Sheet>
        </li>
      </ul>
    </div>
  </nav>
</template>
