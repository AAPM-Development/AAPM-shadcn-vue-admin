import type { Router } from 'vue-router'

import pinia from '@/plugins/pinia/setup'
import { useAccessStore } from '@/stores/access'

import { setupAuthGuard } from './auth-guard'
import { setupCommonGuard } from './common-guard'
import { setupPermissionGuard } from './permission-guard'

export function setupRouterGuard(router: Router) {
  setupCommonGuard(router)
  setupAuthGuard(router)
  setupPermissionGuard(router, () => useAccessStore(pinia).permissions)
}
