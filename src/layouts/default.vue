<script setup lang="ts">
import { animate } from 'motion-v'
import { storeToRefs } from 'pinia'

import { AAPM_EASE, prefersReducedMotion } from '@/components/aapm/motion/easing'
import { enterWithMotionBlur, hideForEnter } from '@/components/aapm/motion/motion-blur'
import AppShell from '@/components/aapm/shell/AppShell.vue'
import CommandMenuPanel from '@/components/command-menu-panel/index.vue'
import ThemePopover from '@/components/custom-theme/theme-popover.vue'
import LanguageChange from '@/components/language-change.vue'
import ToggleTheme from '@/components/toggle-theme.vue'
import { provideAppShell } from '@/composables/use-app-shell'
import { useSidebarConfigStore } from '@/stores/sidebar-config'
import { useThemeStore } from '@/stores/theme'

/* Menu, breadcrumb, context, profile, notifications and bottom navigation all come from the
 * route meta + nav outline + permissions + company → site (B2a). */
provideAppShell()

const route = useRoute()
const { contentLayout } = storeToRefs(useThemeStore())
const { navigationMode, tone } = storeToRefs(useSidebarConfigStore())

/* Route change: outgoing page fades up and out (140ms); incoming page rises 8px and fades in. */
function onBeforeEnter(el: Element) {
  hideForEnter(el as HTMLElement, 10)
}
function onEnter(el: Element, done: () => void) {
  enterWithMotionBlur(el as HTMLElement, { distance: 8, blur: 0, duration: 0.45 }).then(done)
}
function onLeave(el: Element, done: () => void) {
  if (prefersReducedMotion())
    return done()
  const node = el as HTMLElement
  animate(node, { opacity: 0, y: -6 }, { duration: 0.14, ease: AAPM_EASE.out }).then(done)
}
</script>

<template>
  <AppShell
    :focus="Boolean(route.meta.focus)"
    :sidebar="tone"
    :nav-mode="navigationMode === 'vercel' ? 'drill' : 'collapsible'"
    :centered="contentLayout === 'centered'"
  >
    <template #header-start>
      <CommandMenuPanel />
    </template>
    <template #header-end>
      <LanguageChange />
      <ToggleTheme />
      <ThemePopover />
    </template>

    <router-view v-slot="{ Component, route: page }">
      <Transition :css="false" mode="out-in" @before-enter="onBeforeEnter" @enter="onEnter" @leave="onLeave">
        <component :is="Component" :key="page.path" />
      </Transition>
    </router-view>
  </AppShell>
</template>
