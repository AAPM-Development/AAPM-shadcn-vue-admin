// @vitest-environment happy-dom

import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'

import { useShell } from '../shell-state'
import { createUnsavedGuard } from '../use-unsaved-guard'

describe('shell state', () => {
  afterEach(() => {
    delete document.documentElement.dataset.density
    localStorage.clear()
  })

  it('useShell throws outside a shell', () => {
    const Probe = defineComponent({
      setup() {
        useShell()
        return () => h('p')
      },
    })
    expect(() => mount(Probe)).toThrow(/AppShell/)
  })

  it('confirmDiscard resolves true at once when nothing is dirty', async () => {
    const guard = createUnsavedGuard()
    const dirty = ref(false)
    guard.register(dirty)
    await expect(guard.confirmDiscard()).resolves.toBe(true)
    expect(guard.open.value).toBe(false)
  })

  it('confirmDiscard waits for the dialog answer when dirty', async () => {
    const guard = createUnsavedGuard()
    const dirty = ref(true)
    const stop = guard.register(dirty)
    const stay = guard.confirmDiscard()
    expect(guard.open.value).toBe(true)
    guard.resolve(false)
    await expect(stay).resolves.toBe(false)
    expect(guard.open.value).toBe(false)

    const leave = guard.confirmDiscard()
    guard.resolve(true)
    await expect(leave).resolves.toBe(true)

    stop()
    expect(guard.isDirty.value).toBe(false)
  })

  it('density sets and clears data-density and persists', async () => {
    const { useDensity } = await importFresh()
    const { density, setDensity } = useDensity()
    expect(density.value).toBe('auto')
    setDensity('dense')
    await nextTick()
    expect(document.documentElement.dataset.density).toBe('dense')
    expect(localStorage.getItem('aapm.density')).toBe('dense')
    setDensity('auto')
    expect(document.documentElement.dataset.density).toBeUndefined()
  })

  it('a saved density applies on boot, before any control is mounted', async () => {
    localStorage.setItem('aapm.density', 'compact')
    await importFresh()
    expect(document.documentElement.dataset.density).toBe('compact')
  })

  it('every control shares one density', async () => {
    const { useDensity } = await importFresh()
    const first = useDensity()
    const second = useDensity()
    first.setDensity('comfortable')
    expect(second.density.value).toBe('comfortable')
  })

  it('an unknown stored value falls back to auto', async () => {
    localStorage.setItem('aapm.density', 'nonsense')
    const { useDensity } = await importFresh()
    expect(useDensity().density.value).toBe('auto')
    expect(document.documentElement.dataset.density).toBeUndefined()
  })
})

/** A fresh module instance, so the shared density state starts from storage again. */
async function importFresh() {
  const { vi } = await import('vitest')
  vi.resetModules()
  return import('../use-density')
}
