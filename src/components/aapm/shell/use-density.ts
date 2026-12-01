import { computed } from 'vue'

import type { Density } from '@/design-system/contracts'

import { DENSITY_LABEL } from '@/design-system/contracts'

/**
 * Density (UI-FND-011). `auto` keeps the short-screen compaction in adaptive-density.css; the other
 * values set `data-density` on <html>, which those rules override. The state is shared and applied
 * when this module loads, so a saved choice holds on every page, not only where the control shows.
 */
const KEY = 'aapm.density'

function storage(): Pick<Storage, 'getItem' | 'setItem'> | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  }
  catch {
    return null
  }
}

const isDensity = (v: unknown): v is Density => typeof v === 'string' && v in DENSITY_LABEL

function readStored(): Density {
  try {
    const value = storage()?.getItem(KEY)
    return isDensity(value) ? value : 'auto'
  }
  catch {
    return 'auto'
  }
}

function applyDensity(value: Density) {
  if (typeof document === 'undefined')
    return
  if (value === 'auto')
    delete document.documentElement.dataset.density
  else document.documentElement.dataset.density = value
}

const current = shallowRef<Density>(readStored())
applyDensity(current.value)

export function useDensity() {
  function setDensity(value: Density) {
    current.value = value
    applyDensity(value)
    try {
      storage()?.setItem(KEY, value)
    }
    catch {}
  }

  return { density: computed(() => current.value), setDensity }
}
