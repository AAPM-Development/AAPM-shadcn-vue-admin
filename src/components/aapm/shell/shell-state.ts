import type { InjectionKey, Ref } from 'vue'

import type { ActiveContext, ContextScope, Crumb, NavGroup, NavLink, NotificationItem, PermissionState } from '@/design-system/contracts'

/**
 * What the shell renders, provided by the app (`provideAppShell()` in src/composables) so the
 * layer never imports the router or a store. Everything is read-only here; changes go back through
 * the intent functions.
 */
export interface ShellUser {
  name: string
  email: string
  role?: string
  avatar?: string
}

export interface ShellState {
  nav: Readonly<Ref<NavGroup[]>>
  crumbs: Readonly<Ref<Crumb[]>>
  bottomNav: Readonly<Ref<{ items: NavLink[], overflow: NavLink[] }>>
  context: Readonly<Ref<ContextScope>>
  /** Another browser tab switched company or site; this tab still shows its old data. */
  contextChangedElsewhere: Readonly<Ref<boolean>>
  permissions: Readonly<Ref<PermissionState>>
  user: Readonly<Ref<ShellUser>>
  notifications: Readonly<Ref<NotificationItem[]>>
  /** Current route path. */
  path: Readonly<Ref<string>>
  navigate: (to: string) => void
  setContext: (next: ActiveContext) => void
  retryPermissions: () => void
  /** Reload this tab's data after `contextChangedElsewhere`. */
  reload: () => void
  /** Profile and notification intents (`profile`, `settings`, `sign-out`, `notification:<id>` …). */
  intent: (name: string, payload?: unknown) => void
}

export const SHELL_KEY: InjectionKey<ShellState> = Symbol('aapm-shell')

export function provideShellState(state: ShellState): ShellState {
  provide(SHELL_KEY, state)
  return state
}

export function useShell(): ShellState {
  const state = inject(SHELL_KEY, null)
  if (!state)
    throw new Error('useShell() needs an AppShell: call provideAppShell() (or provideShellState) in an ancestor.')
  return state
}
