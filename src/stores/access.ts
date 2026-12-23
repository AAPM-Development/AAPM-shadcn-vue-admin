import { defineStore } from 'pinia'

import type { PermissionState } from '@/design-system/contracts'

/**
 * Demo access model (B2a). In the product the signed-in user and their permission keys come from
 * the server; here a role picks a fixed key set so the template can show the menu re-filtering.
 * Keys follow `area.action`; `*` grants everything.
 */
export type DemoRole = 'admin' | 'manajer' | 'staf-gudang'

export const ROLE_LABEL: Record<DemoRole, string> = {
  'admin': 'Admin',
  'manajer': 'Manajer farm',
  'staf-gudang': 'Staf gudang',
}

export const ROLE_KEYS: Record<DemoRole, string[]> = {
  'admin': ['*'],
  'manajer': ['purchases.view', 'purchases.create', 'tasks.view', 'apps.view', 'users.manage', 'ai.use', 'billing.view'],
  'staf-gudang': ['purchases.view', 'tasks.view', 'ai.use'],
}

export const useAccessStore = defineStore('aapm-access', () => {
  const role = shallowRef<DemoRole>('admin')
  const status = shallowRef<'ready' | 'loading' | 'error'>('ready')

  const permissions = computed<PermissionState>(() => {
    if (status.value === 'loading')
      return { status: 'loading' }
    if (status.value === 'error')
      return { status: 'error', message: 'Izin belum termuat.' }
    return { status: 'ready', keys: new Set(ROLE_KEYS[role.value]) }
  })

  const user = computed(() => ({ name: 'Pengguna Demo', email: 'pengguna.demo@contoh.test', role: ROLE_LABEL[role.value] }))

  function setRole(next: DemoRole) {
    role.value = next
  }

  /** The demo store is always ready; a real one would refetch here. */
  function retry() {
    status.value = 'ready'
  }

  return { role, status, permissions, user, setRole, retry }
})
