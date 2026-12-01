<script setup lang="ts">
import type { AnchorScroller } from '@/composables/use-anchor-scroll'

import { prefersReducedMotion } from '@/components/aapm/motion/easing'
import { scrollToAnchorWhenStable } from '@/composables/use-anchor-scroll'

/**
 * In-page sections (UI-FND-003) for long forms and detail pages: a rail beside the content on
 * wide screens, a chip strip that scrolls inside itself on phones. The section in view is marked;
 * a click scrolls to it and updates the address so the link can be shared.
 */
const props = withDefaults(defineProps<{
  items: { id: string, label: string }[]
  /** Smooth-scroll adapter (e.g. Lenis); native scrolling when absent. */
  scroller?: AnchorScroller | null
  /** Space kept above a section, for the sticky header. */
  offset?: number
}>(), { scroller: null, offset: 80 })

const current = shallowRef(props.items[0]?.id)
let observer: IntersectionObserver | null = null

onMounted(() => {
  if (typeof IntersectionObserver === 'undefined')
    return
  observer = new IntersectionObserver((entries) => {
    const visible = entries.find(e => e.isIntersecting)
    if (visible)
      current.value = visible.target.id
  }, { rootMargin: '-20% 0px -70% 0px' })
  for (const item of props.items) {
    const el = document.getElementById(item.id)
    if (el)
      observer.observe(el)
  }
})
onBeforeUnmount(() => observer?.disconnect())

function go(id: string) {
  current.value = id
  history.replaceState(history.state, '', `#${id}`)
  scrollToAnchorWhenStable(id, { scroller: props.scroller, offset: props.offset, reducedMotion: prefersReducedMotion() })
}
</script>

<template>
  <!-- inline-size containment: the chip strip scrolls inside itself and never widens its parent grid (#98, #99) -->
  <nav data-slot="section-nav" aria-label="Bagian halaman" class="w-full min-w-0 [contain:inline-size] lg:[contain:none]">
    <ol class="flex min-w-0 gap-1 overflow-x-auto overscroll-x-contain pb-1 [scrollbar-width:thin] lg:flex-col lg:overflow-visible lg:pb-0">
      <li v-for="item in items" :key="item.id" class="shrink-0 lg:shrink">
        <a
          :href="`#${item.id}`"
          :aria-current="current === item.id ? 'location' : undefined"
          class="relative flex min-h-9 items-center rounded-full px-3 text-sm whitespace-nowrap text-muted-foreground hover:text-foreground aapm-motion aapm-focus aria-[current=location]:bg-(--nav-active) aria-[current=location]:font-medium aria-[current=location]:text-foreground lg:min-h-8 lg:rounded-control lg:whitespace-normal lg:wrap-anywhere lg:before:absolute lg:before:inset-y-1.5 lg:before:-left-1 lg:before:w-0.5 lg:before:rounded-full lg:aria-[current=location]:before:bg-primary"
          @click.prevent="go(item.id)"
        >
          {{ item.label }}
        </a>
      </li>
    </ol>
  </nav>
</template>
