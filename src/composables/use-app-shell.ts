import type { ShellState } from '@/components/aapm/shell/shell-state'
import type { NotificationItem } from '@/design-system/contracts'

import { provideShellState } from '@/components/aapm/shell/shell-state'
import { createUnsavedGuard, UNSAVED_KEY } from '@/components/aapm/shell/use-unsaved-guard'
import { buildBottomNav, buildCrumbs, buildNav } from '@/lib/navigation'
import { NAV_OUTLINE } from '@/router/nav-outline'
import { routeFacts } from '@/router/route-facts'
import { useAccessStore } from '@/stores/access'
import { useAuthStore } from '@/stores/auth'
import { useContextStore } from '@/stores/context'
import { useNotificationStore } from '@/stores/notifications'

/**
 * App side of the shell (B2a): route meta + nav outline + permissions + company → site context →
 * the contracts the layer renders. Call once in the layout that renders <AppShell>.
 */
export function provideAppShell() {
  const router = useRouter()
  const route = useRoute()
  const access = useAccessStore()
  const context = useContextStore()
  const inbox = useNotificationStore()
  const auth = useAuthStore()

  const facts = routeFacts(router.getRoutes())
  const guard = createUnsavedGuard()
  provide(UNSAVED_KEY, guard)

  function intent(name: string, payload?: unknown) {
    switch (name) {
      case 'profile':
      case 'settings':
        router.push('/settings')
        break
      case 'sign-out':
        auth.isLogin = false
        router.push('/auth/sign-in')
        break
      case 'notification:open': {
        const item = payload as NotificationItem
        inbox.markRead(item.id)
        if (item.to)
          router.push(item.to)
        break
      }
      case 'notification:read':
        inbox.markRead(payload as string)
        break
      case 'notification:read-all':
        inbox.markAllRead()
        break
    }
  }

  const state: ShellState = {
    nav: computed(() => buildNav(NAV_OUTLINE, facts, access.permissions)),
    crumbs: computed(() => buildCrumbs(route.path, facts)),
    bottomNav: computed(() => buildBottomNav(NAV_OUTLINE, facts, access.permissions)),
    context: computed(() => context.scope),
    contextChangedElsewhere: computed(() => context.changedElsewhere),
    permissions: computed(() => access.permissions),
    user: computed(() => access.user),
    notifications: computed(() => inbox.items),
    path: computed(() => route.path),
    navigate: to => void router.push(to),
    async setContext(next) {
      if (await guard.confirmDiscard())
        context.setActive(next)
    },
    retryPermissions: () => access.retry(),
    async reload() {
      if (await guard.confirmDiscard())
        location.reload()
    },
    intent,
  }

  provideShellState(state)
  return { state, guard }
}
