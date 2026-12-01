import { describe, expect, it } from 'vitest'

import { DENSITY_LABEL, isNavParent } from '../navigation'

describe('navigation contracts', () => {
  it('labels every density', () => {
    expect(DENSITY_LABEL).toEqual({ auto: 'Otomatis', comfortable: 'Nyaman', compact: 'Ringkas', dense: 'Padat' })
  })

  it('isNavParent distinguishes parents', () => {
    expect(isNavParent({ label: 'Pengaturan', children: [] })).toBe(true)
    expect(isNavParent({ label: 'Ringkasan farm', to: '/dashboard' })).toBe(false)
  })
})
