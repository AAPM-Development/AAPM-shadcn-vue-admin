// @vitest-environment happy-dom

import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useAccessStore } from '../access'
import { DEMO_COMPANIES, resolveActive, useContextStore } from '../context'

class FakeChannel {
  static last: FakeChannel | null = null
  posted: unknown[] = []
  onmessage: ((e: { data: unknown }) => void) | null = null
  constructor(public name: string) {
    FakeChannel.last = this
  }

  postMessage(data: unknown) {
    this.posted.push(data)
  }

  close() {}
}

describe('context store', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.stubGlobal('BroadcastChannel', FakeChannel)
    setActivePinia(createPinia())
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('active pair that no longer exists falls back and persists', () => {
    const [first, second] = DEMO_COMPANIES
    expect(resolveActive(DEMO_COMPANIES, { companyId: first!.id, siteId: 'dihapus' })).toEqual({ companyId: first!.id, siteId: first!.sites[0]!.id })
    expect(resolveActive(DEMO_COMPANIES, { companyId: 'hilang', siteId: 'x' })).toEqual({ companyId: first!.id, siteId: first!.sites[0]!.id })
    expect(resolveActive(DEMO_COMPANIES, { companyId: second!.id, siteId: second!.sites[0]!.id })).toEqual({ companyId: second!.id, siteId: second!.sites[0]!.id })
    expect(resolveActive(DEMO_COMPANIES, null)).toEqual({ companyId: first!.id, siteId: first!.sites[0]!.id })

    localStorage.setItem('aapm.context', JSON.stringify({ companyId: first!.id, siteId: 'dihapus' }))
    setActivePinia(createPinia())
    const store = useContextStore()
    expect(store.active).toEqual({ companyId: first!.id, siteId: first!.sites[0]!.id })
    expect(JSON.parse(localStorage.getItem('aapm.context')!)).toEqual(store.active)

    localStorage.setItem('aapm.context', '{not json')
    setActivePinia(createPinia())
    expect(useContextStore().active.companyId).toBe(first!.id)
  })

  it('setActive broadcasts and a foreign change raises the banner flag', () => {
    const store = useContextStore()
    const second = DEMO_COMPANIES[1]!
    store.setActive({ companyId: second.id, siteId: second.sites[0]!.id })
    expect(FakeChannel.last!.posted).toEqual([{ companyId: second.id, siteId: second.sites[0]!.id }])
    expect(store.changedElsewhere).toBe(false)
    expect(store.scope.active.companyId).toBe(second.id)

    FakeChannel.last!.onmessage!({ data: { companyId: DEMO_COMPANIES[0]!.id, siteId: DEMO_COMPANIES[0]!.sites[0]!.id } })
    expect(store.changedElsewhere).toBe(true)
    // This tab keeps showing its own pair until it reloads.
    expect(store.active.companyId).toBe(second.id)
    store.setActive({ companyId: 'tidak-ada', siteId: 'x' })
    expect(store.active.companyId).toBe(second.id)
  })
})

describe('access store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('roles map to permission keys and admin holds everything', () => {
    const access = useAccessStore()
    expect(access.role).toBe('admin')
    expect(access.permissions).toMatchObject({ status: 'ready' })
    expect([...(access.permissions as { keys: ReadonlySet<string> }).keys]).toEqual(['*'])
    access.setRole('staf-gudang')
    expect((access.permissions as { keys: ReadonlySet<string> }).keys.has('users.manage')).toBe(false)
    expect((access.permissions as { keys: ReadonlySet<string> }).keys.has('tasks.view')).toBe(true)
    expect(access.user.role).toBe('Staf gudang')
  })
})
