import { describe, expect, it } from 'vitest'

import type { NavOutline, PermissionState, RouteFact } from '@/design-system/contracts'

import { activeHref, buildBottomNav, buildCrumbs, buildNav, canOpen, flattenNav } from '../navigation'

const facts: RouteFact[] = [
  { path: '/', meta: { title: 'Beranda' } },
  { path: '/dashboard', meta: { title: 'Ringkasan farm', icon: 'dashboard', bottomNav: true } },
  { path: '/tasks', meta: { title: 'Tugas', permission: 'tasks.view', bottomNav: true } },
  { path: '/users', meta: { title: 'Pengguna', permission: 'users.manage' } },
  { path: '/settings', meta: { title: 'Pengaturan', parent: '/dashboard' } },
  { path: '/settings/account', meta: { title: 'Akun', parent: '/settings' } },
  { path: '/settings/display', meta: { title: 'Layar', parent: '/settings', permission: 'settings.display' } },
  { path: '/loop-a', meta: { title: 'A', parent: '/loop-b' } },
  { path: '/loop-b', meta: { title: 'B', parent: '/loop-a' } },
]
const outline: NavOutline = [
  { label: 'Operasional', items: ['/dashboard', '/tasks', '/users', '/tidak-ada'] },
  { label: 'Sistem', items: [
    { label: 'Pengaturan', icon: 'settings', children: ['/settings/account', '/settings/display'] },
    { label: 'Repositori sumber', to: 'https://github.com/AAPM-Development', external: true, icon: 'external' },
  ] },
  { label: 'Admin', items: ['/users'] },
]
const ready = (...keys: string[]): PermissionState => ({ status: 'ready', keys: new Set(keys) })

describe('canOpen', () => {
  it('canOpen honours wildcard, key, loading and error', () => {
    const open = { title: 'Ringkasan' }
    const locked = { title: 'Tugas', permission: 'tasks.view' }
    expect(canOpen(open, { status: 'loading' })).toBe(true)
    expect(canOpen(locked, { status: 'loading' })).toBe(false)
    expect(canOpen(locked, { status: 'error', message: 'x' })).toBe(false)
    expect(canOpen(locked, ready('tasks.view'))).toBe(true)
    expect(canOpen(locked, ready('*'))).toBe(true)
    expect(canOpen(locked, ready('users.manage'))).toBe(false)
  })
})

describe('buildNav', () => {
  it('buildNav drops forbidden items, empty parents and empty groups', () => {
    const nav = buildNav(outline, facts, ready())
    expect(nav.map(g => g.label)).toEqual(['Operasional', 'Sistem'])
    expect(nav[0]!.items).toEqual([{ label: 'Ringkasan farm', to: '/dashboard', icon: 'dashboard' }])
    // Pengaturan keeps Akun (no permission) and drops Layar (needs settings.display).
    expect(nav[1]!.items[0]).toEqual({ label: 'Pengaturan', icon: 'settings', children: [{ label: 'Akun', to: '/settings/account' }] })

    const none = buildNav([{ label: 'Admin', items: ['/users', { label: 'Kosong', children: ['/users'] }] }], facts, ready())
    expect(none).toEqual([])
  })

  it('buildNav ignores unknown outline paths and keeps external links', () => {
    const nav = buildNav(outline, facts, ready('*'))
    expect(nav[0]!.items.map(i => i.label)).toEqual(['Ringkasan farm', 'Tugas', 'Pengguna'])
    expect(nav[1]!.items[1]).toEqual({ label: 'Repositori sumber', to: 'https://github.com/AAPM-Development', external: true, icon: 'external' })
    expect(nav[2]!.items).toEqual([{ label: 'Pengguna', to: '/users', permission: 'users.manage' }])
  })

  it('buildNav keeps inline links, filtered by their own permission', () => {
    const inline: NavOutline = [{ label: 'Halaman', items: [
      { label: 'Halaman galat', icon: 'errors', children: [{ label: '403 · Akses ditolak', to: '/errors/403' }, { label: 'Rahasia', to: '/errors/999', permission: 'x.secret' }] },
      { label: 'Profil', to: '/settings' },
    ] }]
    expect(buildNav(inline, facts, ready())).toEqual([{ label: 'Halaman', items: [
      { label: 'Halaman galat', icon: 'errors', children: [{ label: '403 · Akses ditolak', to: '/errors/403' }] },
      { label: 'Profil', to: '/settings' },
    ] }])
  })

  it('flattenNav lists every link once, parents expanded', () => {
    expect(flattenNav(buildNav(outline, facts, ready('*'))).map(l => l.to)).toEqual(['/dashboard', '/tasks', '/users', '/settings/account', '/settings/display', 'https://github.com/AAPM-Development'])
  })
})

describe('buildCrumbs', () => {
  it('buildCrumbs follows parents to the root and stops on cycles', () => {
    expect(buildCrumbs('/settings/account', facts)).toEqual([
      { label: 'Ringkasan farm', to: '/dashboard' },
      { label: 'Pengaturan', to: '/settings' },
      { label: 'Akun' },
    ])
    expect(buildCrumbs('/loop-a', facts)).toEqual([{ label: 'B', to: '/loop-b' }, { label: 'A' }])
    expect(buildCrumbs('/tidak-ada-sama-sekali', [{ path: '/x', meta: { title: 'X' } }])).toEqual([])
  })

  it('buildCrumbs matches the longest prefix for detail routes', () => {
    expect(buildCrumbs('/settings/account/', facts).at(-1)).toEqual({ label: 'Akun' })
    expect(buildCrumbs('/tasks/T-1042', facts)).toEqual([{ label: 'Tugas', to: '/tasks' }])
  })
})

describe('buildBottomNav', () => {
  it('buildBottomNav keeps outline order and overflows past max', () => {
    expect(buildBottomNav(outline, facts, ready()).items.map(l => l.to)).toEqual(['/dashboard'])
    expect(buildBottomNav(outline, facts, ready('*')).items.map(l => l.to)).toEqual(['/dashboard', '/tasks'])
    const many: RouteFact[] = Array.from({ length: 7 }, (_, i) => ({ path: `/p${i}`, meta: { title: `P${i}`, bottomNav: true } }))
    const out = buildBottomNav([{ label: 'G', items: many.map(f => f.path) }], many, ready())
    expect(out.items.map(l => l.to)).toEqual(['/p0', '/p1', '/p2', '/p3'])
    expect(out.overflow.map(l => l.to)).toEqual(['/p4', '/p5', '/p6'])
  })

  it('buildBottomNav prefers the short title for its small labels', () => {
    const short: RouteFact[] = [{ path: '/dashboard', meta: { title: 'Ringkasan farm', shortTitle: 'Ringkasan', bottomNav: true } }]
    expect(buildBottomNav([{ label: 'G', items: ['/dashboard'] }], short, ready()).items[0]!.label).toBe('Ringkasan')
    expect(buildNav([{ label: 'G', items: ['/dashboard'] }], short, ready())[0]!.items[0]!.label).toBe('Ringkasan farm')
  })
})

describe('activeHref', () => {
  it('activeHref picks the longest matching prefix', () => {
    const links = [{ label: 'A', to: '/settings' }, { label: 'B', to: '/settings/account' }, { label: 'X', to: 'https://x.test', external: true }]
    expect(activeHref('/settings/account/2fa', links)).toBe('/settings/account')
    expect(activeHref('/settings', links)).toBe('/settings')
    expect(activeHref('/settingsx', links)).toBeUndefined()
  })
})
