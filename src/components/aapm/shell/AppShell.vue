<script setup lang="ts">
import BrandMark from '@/components/aapm/brand-mark.vue'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { buttonVariants } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarRail, SidebarTrigger } from '@/components/ui/sidebar'
import { cn } from '@/lib/utils'

import AppBreadcrumbs from './AppBreadcrumbs.vue'
import BottomNav from './BottomNav.vue'
import ContextBanner from './ContextBanner.vue'
import ContextSwitcher from './ContextSwitcher.vue'
import NotificationPanel from './NotificationPanel.vue'
import ProfileMenu from './ProfileMenu.vue'
import { useShell } from './shell-state'
import ShellSidebar from './ShellSidebar.vue'
import { useDensity } from './use-density'
import { createUnsavedGuard, UNSAVED_KEY } from './use-unsaved-guard'

/**
 * The authenticated app shell (UI-FND-001). Everything it shows comes from the injected
 * ShellState (provideAppShell): the permission-filtered menu, breadcrumb, company → site, profile,
 * notifications and the phone bottom navigation. It owns the skip link, the landmarks and the
 * "Perubahan belum disimpan" dialog that the safe back and the context switch wait on.
 */
const props = withDefaults(defineProps<{
  defaultOpen?: boolean
  navMode?: 'collapsible' | 'drill'
  /** Center the content column (theme "content layout: centered"). */
  centered?: boolean
}>(), { defaultOpen: true, navMode: 'collapsible', centered: false })

const shell = useShell()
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
  <SidebarProvider data-slot="app-shell" :default-open="props.defaultOpen">
    <a
      href="#konten-utama"
      data-slot="skip-link"
      class="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-(--z-skip) rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-(--shadow-pop) aapm-focus"
    >Lewati ke konten</a>

    <Sidebar collapsible="icon" data-slot="app-sidebar" class="z-(--z-sidebar)">
      <SidebarHeader class="h-14 justify-center border-b py-1">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton as-child size="lg" tooltip="Beranda">
              <RouterLink to="/dashboard" aria-label="AAPM Cloud ERP: beranda">
                <BrandMark class="h-7 shrink-0" />
                <span class="grid min-w-0 leading-tight">
                  <span class="truncate text-sm font-semibold tracking-title">AAPM Cloud ERP</span>
                  <span class="truncate text-micro text-muted-foreground">PT Agung Abadi Putra Mandiri</span>
                </span>
              </RouterLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <ShellSidebar :nav="shell.nav.value" :path="shell.path.value" :permissions="shell.permissions.value" :mode="props.navMode" @retry="shell.retryPermissions()" />
      </SidebarContent>

      <SidebarFooter class="border-t p-2">
        <ProfileMenu :user="shell.user.value" @intent="shell.intent" />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>

    <SidebarInset class="w-full max-w-full peer-data-[state=collapsed]:w-[calc(100%-var(--sidebar-width-icon)-1rem)] peer-data-[state=expanded]:w-[calc(100%-var(--sidebar-width))]">
      <header data-slot="app-header" class="sticky top-0 z-(--z-chrome) flex h-14 min-w-0 shrink-0 items-center gap-2 border-b border-border/70 bg-(--topbar-bg) px-3 backdrop-blur-xl sm:gap-3 sm:px-4">
        <SidebarTrigger class="-ms-1 shrink-0" aria-label="Buka atau tutup sidebar" title="Buka atau tutup sidebar" />
        <Separator orientation="vertical" class="hidden sm:block" />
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
      </header>

      <ContextBanner :show="shell.contextChangedElsewhere.value" @reload="shell.reload()" />

      <main
        id="konten-utama"
        tabindex="-1"
        data-slot="app-main"
        :class="cn(
          'relative grow px-4 pt-2 pb-(--shell-clearance) outline-none sm:px-6 md:pb-10',
          props.centered ? 'container mx-auto' : '',
        )"
      >
        <slot />
      </main>

      <BottomNav :items="shell.bottomNav.value.items" :overflow="shell.bottomNav.value.overflow" :path="shell.path.value" />
    </SidebarInset>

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
  </SidebarProvider>
</template>
