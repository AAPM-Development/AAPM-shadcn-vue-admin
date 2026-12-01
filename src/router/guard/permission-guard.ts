import type { Router } from 'vue-router'

import type { PermissionState } from '@/design-system/contracts'

import { canOpen } from '@/lib/navigation'

/**
 * Pages the user may not open go to the 403 "Tanpa akses" screen, with the requested address kept
 * in `from`. The menu, bottom navigation and command menu use the same `canOpen`, so a page hidden
 * from the menu is also closed to a typed or shared URL.
 */
export function setupPermissionGuard(router: Router, permissions: () => PermissionState) {
  router.beforeEach((to) => {
    if (!canOpen(to.meta, permissions()))
      return { path: '/errors/403', query: { from: to.fullPath } }
  })
}
