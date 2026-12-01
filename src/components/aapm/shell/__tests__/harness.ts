import type { Component } from 'vue'

import { mount } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'

import type { Company, NavGroup, PermissionState } from '@/design-system/contracts'

import { SidebarProvider } from '@/components/ui/sidebar'

import type { ShellState } from '../shell-state'

import { SHELL_KEY } from '../shell-state'
import { createUnsavedGuard, UNSAVED_KEY } from '../use-unsaved-guard'

export const stubs = { RouterLink: { props: ['to'], template: '<a :href="to" v-bind="$attrs"><slot /></a>' } }

export const NAV: NavGroup[] = [
  { label: 'Operasional', items: [
    { label: 'Ringkasan farm', to: '/dashboard', icon: 'dashboard' },
    { label: 'Tugas', to: '/tasks', icon: 'tasks', badge: '3' },
  ] },
  { label: 'Sistem', items: [
    { label: 'Pengaturan', icon: 'settings', children: [{ label: 'Profil', to: '/settings' }, { label: 'Akun', to: '/settings/account' }] },
    { label: 'Repositori sumber', to: 'https://github.com/AAPM-Development', icon: 'external', external: true },
  ] },
]

export const COMPANIES: Company[] = [
  { id: 'aapm', name: 'PT Agung Abadi Putra Mandiri', sites: [{ id: 'farm', name: 'Farm Payakumbuh' }, { id: 'gudang', name: 'Gudang pakan' }] },
  { id: 'pakan', name: 'PT AAPM — Unit Pakan', sites: [{ id: 'pabrik', name: 'Pabrik pakan' }] },
]

export const READY: PermissionState = { status: 'ready', keys: new Set(['*']) }

export function makeShell(overrides: Partial<ShellState> = {}): ShellState {
  return {
    nav: ref(NAV),
    crumbs: ref([{ label: 'Pengaturan', to: '/settings' }, { label: 'Akun' }]),
    bottomNav: ref({ items: [], overflow: [] }),
    context: ref({ companies: COMPANIES, active: { companyId: 'aapm', siteId: 'farm' } }),
    contextChangedElsewhere: ref(false),
    permissions: ref(READY),
    user: ref({ name: 'Pengguna Demo', email: 'pengguna.demo@contoh.test', role: 'Admin' }),
    notifications: ref([]),
    path: ref('/settings/account'),
    navigate: () => {},
    setContext: () => {},
    retryPermissions: () => {},
    reload: () => {},
    intent: () => {},
    ...overrides,
  }
}

const mounted: { unmount: () => void }[] = []

/** Unmount everything mountInShell mounted (call before clearing document.body). */
export function unmountAll() {
  while (mounted.length)
    mounted.pop()!.unmount()
}

/** Mount inside a SidebarProvider with a shell and an unsaved guard provided. */
export function mountInShell(component: Component, options: { props?: Record<string, unknown>, shell?: ShellState, guard?: ReturnType<typeof createUnsavedGuard>, slots?: Record<string, string>, stubs?: Record<string, unknown> } = {}) {
  const shell = options.shell ?? makeShell()
  const guard = options.guard ?? createUnsavedGuard()
  const Host = defineComponent({
    setup: (_, { attrs }) => () => h(SidebarProvider, null, { default: () => h(component, attrs, options.slots ? Object.fromEntries(Object.entries(options.slots).map(([k, v]) => [k, () => h('div', { innerHTML: v })])) : undefined) }),
  })
  const wrapper = mount(Host, { attrs: options.props, attachTo: document.body, global: { stubs: { ...stubs, ...options.stubs }, provide: { [SHELL_KEY as symbol]: shell, [UNSAVED_KEY as symbol]: guard } } })
  mounted.push(wrapper)
  return { wrapper, shell, guard }
}
