<script setup lang="ts">
import BrandMark from '@/components/aapm/brand-mark.vue'
import AppFrame from '@/components/aapm/kit/AppFrame.vue'
import { useAppLink } from '@/components/aapm/kit/nav'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { buttonVariants } from '@/components/ui/button'

import AppBreadcrumbs from './AppBreadcrumbs.vue'
import BottomNav from './BottomNav.vue'
import ContextBanner from './ContextBanner.vue'
import ContextSwitcher from './ContextSwitcher.vue'
import NotificationPanel from './NotificationPanel.vue'
import ProfileMenu from './ProfileMenu.vue'
import SafeBack from './SafeBack.vue'
import { useShell } from './shell-state'
import ShellSidebar from './ShellSidebar.vue'
import { useDensity } from './use-density'
import { createUnsavedGuard, UNSAVED_KEY } from './use-unsaved-guard'

/**
 * The authenticated app shell (UI-FND-001): the portable AppFrame filled with everything the app
 * injects (provideAppShell): the permission-filtered menu, breadcrumb, company → site, profile,
 * notifications and the phone bottom navigation. It owns the "Perubahan belum disimpan" dialog that
 * the safe back and the context switch wait on.
 */
const props = withDefaults(defineProps<{
  defaultOpen?: boolean
  navMode?: 'collapsible' | 'drill'
  /** Center the content column (theme "content layout: centered"). */
  centered?: boolean
  /** A page to fill in: the menu steps back to its rail. */
  focus?: boolean
  /** Dark beside a light page, or following the theme. */
  sidebar?: 'dark' | 'theme'
}>(), { defaultOpen: undefined, navMode: 'collapsible', centered: false, focus: false, sidebar: 'dark' })

const shell = useShell()
const link = useAppLink()
// Applies the saved density on every page, not only on the page that shows the control.
useDensity()

const injected = inject(UNSAVED_KEY, null)
const guard = injected ?? createUnsavedGuard()
if (!injected)
  provide(UNSAVED_KEY, guard)

/** Esc or an outside click counts as "Tetap di sini", so a pending switch or back always settles. */
function onDialogOpenChange(open: boolean) {
  if (!open)
    guard.resolve(false)
}
</script>

<template>
  <AppFrame data-slot="app-shell" :default-open="props.defaultOpen" :focus="props.focus" :sidebar="props.sidebar" :centered="props.centered">
    <template #brand="{ rail }">
      <component :is="link.is" v-bind="link.to('/dashboard')" aria-label="AAPM Cloud ERP: beranda" class="flex min-w-0 items-center rounded-control aapm-focus">
        <BrandMark :variant="rail ? 'icon' : 'logo'" alt="" class="h-8" />
      </component>
    </template>

    <template #menu="{ panelClass }">
      <ShellSidebar :nav="shell.nav.value" :path="shell.path.value" :permissions="shell.permissions.value" :mode="props.navMode" :panel-class="panelClass" @retry="shell.retryPermissions()" />
    </template>

    <template #header>
      <SafeBack icon-only class="hidden md:inline-flex" />
      <AppBreadcrumbs :crumbs="shell.crumbs.value" class="hidden md:flex" />
      <slot name="header-start" />
      <div class="min-w-0 flex-1" />
      <ContextSwitcher :scope="shell.context.value" class="min-w-0" @change="shell.setContext" />
      <NotificationPanel
        :items="shell.notifications.value"
        @open="shell.intent('notification:open', $event)"
        @mark-read="shell.intent('notification:read', $event)"
        @mark-all-read="shell.intent('notification:read-all')"
      />
      <div class="hidden shrink-0 items-center gap-1 sm:flex">
        <slot name="header-end" />
      </div>
      <ProfileMenu compact :user="shell.user.value" @intent="shell.intent" />
    </template>

    <template #banner>
      <ContextBanner :show="shell.contextChangedElsewhere.value" @reload="shell.reload()" />
    </template>

    <slot />

    <template #after>
      <BottomNav :items="shell.bottomNav.value.items" :overflow="shell.bottomNav.value.overflow" :path="shell.path.value" />

      <AlertDialog :open="guard.open.value" @update:open="onDialogOpenChange">
        <AlertDialogContent data-slot="unsaved-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Perubahan belum disimpan</AlertDialogTitle>
            <AlertDialogDescription>Isian di halaman ini akan hilang kalau Anda pindah sekarang.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel @click.capture="guard.resolve(false)">
              Tetap di sini
            </AlertDialogCancel>
            <AlertDialogAction :class="buttonVariants({ variant: 'destructive' })" @click.capture="guard.resolve(true)">
              Tinggalkan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </template>
  </AppFrame>
</template>
