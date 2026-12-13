import { describe, expect, it } from 'vitest'

import { filterPackageSections, PACKAGE_SECTIONS } from '../package-docs/reference'

describe('find a Vue package component', () => {
  it('finds subcomponents by their API name without matching case or spacing', () => {
    const results = filterPackageSections('  dÎALOg   CONTENT ')
    expect(results).toHaveLength(1)
    expect(results[0]!.families.map(family => family.id)).toEqual(['dialog'])
  })

  it('finds families by their use case and keeps their original categories', () => {
    const results = filterPackageSections('foto profil')
    expect(results.map(section => section.name)).toEqual(['Dasar'])
    expect(results[0]!.families.map(family => family.id)).toEqual(['avatar'])
  })

  it('returns the complete grouped catalog for an empty query', () => {
    expect(filterPackageSections('   ')).toBe(PACKAGE_SECTIONS)
  })

  it('reports no matches without empty category groups', () => {
    expect(filterPackageSections('tidak-ada-komponen-ini')).toEqual([])
  })
})
