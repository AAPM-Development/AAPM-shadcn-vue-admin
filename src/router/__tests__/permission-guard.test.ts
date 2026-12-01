import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { routes } from 'vue-router/auto-routes'

import type { PermissionState } from '@/design-system/contracts'

import { ICON_NAMES } from '@/components/aapm/icon/registry'
import { buildNav, flattenNav } from '@/lib/navigation'

import { setupPermissionGuard } from '../guard/permission-guard'
import { NAV_OUTLINE } from '../nav-outline'
import { routeFacts } from '../route-facts'

const Stub = { template: '<p />' }

function makeRouter(permissions: PermissionState) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: Stub },
      { path: '/users', component: Stub, meta: { title: 'Pengguna', permission: 'users.manage' } },
      { path: '/dashboard', component: Stub, meta: { title: 'Ringkasan farm' } },
      { path: '/errors/:code', component: Stub },
    ],
  })
  setupPermissionGuard(router, () => permissions)
  return router
}

describe('permission guard', () => {
  it('guard redirects a forbidden path to 403', async () => {
    const router = makeRouter({ status: 'ready', keys: new Set(['tasks.view']) })
    await router.push('/users?tab=aktif')
    expect(router.currentRoute.value.path).toBe('/errors/403')
    expect(router.currentRoute.value.query.from).toBe('/users?tab=aktif')
  })

  it('guard lets permitted and permission-free paths through', async () => {
    const router = makeRouter({ status: 'ready', keys: new Set(['users.manage']) })
    await router.push('/users')
    expect(router.currentRoute.value.path).toBe('/users')
    await router.push('/dashboard')
    expect(router.currentRoute.value.path).toBe('/dashboard')
  })
})

describe('route facts and outline', () => {
  it('route facts dedupe layout wrappers and keep only titled pages', () => {
    const facts = routeFacts([
      { path: '/dashboard', meta: {} },
      { path: '/dashboard/', meta: { title: 'Ringkasan farm' } },
      { path: '/marketing', meta: { layout: 'marketing' } },
    ])
    expect(facts).toEqual([{ path: '/dashboard', meta: { title: 'Ringkasan farm' } }])
  })

  it('every top-level item has a registry icon for the collapsed rail, and the brand kit is linked', () => {
    const facts = routeFacts(createRouter({ history: createMemoryHistory(), routes }).getRoutes())
    const nav = buildNav(NAV_OUTLINE, facts, { status: 'ready', keys: new Set(['*']) })
    for (const group of nav) {
      for (const node of group.items) {
        expect(node.icon, node.label).toBeTruthy()
        expect(ICON_NAMES, node.label).toContain(node.icon)
      }
    }
    expect(flattenNav(nav).some(l => l.to === '/brand')).toBe(true)
  })

  it('every outline path is a real route with a title', () => {
    const facts = routeFacts(createRouter({ history: createMemoryHistory(), routes }).getRoutes())
    const known = new Set(facts.map(f => f.path))
    const paths = NAV_OUTLINE.flatMap(g => g.items.flatMap(e => typeof e === 'string' ? [e] : 'children' in e ? e.children.filter(c => typeof c === 'string') : []))
    expect(paths.length).toBeGreaterThan(5)
    for (const p of paths)
      expect(known.has(p), p).toBe(true)
  })
})
