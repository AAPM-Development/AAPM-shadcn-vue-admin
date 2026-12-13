import * as publicExports from '@aapm/ui-vue'
import { describe, expect, it } from 'vitest'

import { PACKAGE_FAMILIES } from '../package-docs/reference'

const samples = import.meta.glob<string>('../package-docs/examples/*.vue', { query: '?raw', import: 'default', eager: true })

describe('package component catalog', () => {
  it('documents all public runtime exports once', () => {
    const documented = PACKAGE_FAMILIES.flatMap(family => [
      ...family.parts.map(part => part.name),
      ...(family.helpers ?? []).map(helper => helper.name),
    ])
    expect(documented.sort()).toEqual(Object.keys(publicExports).sort())
  })

  it('has one runnable example per family that uses the package imports and every documented part', () => {
    expect(Object.keys(samples).sort())
      .toEqual(PACKAGE_FAMILIES.map(family => `../package-docs/examples/${family.id}.vue`).sort())

    for (const family of PACKAGE_FAMILIES) {
      const example = samples[`../package-docs/examples/${family.id}.vue`]!
      expect(example, family.name).toContain('from \'@aapm/ui-vue\'')
      for (const part of family.parts)
        expect(example, part.name).toMatch(new RegExp(`<${part.name}[\\s/>]`))
    }
  })

  it('does not require root-level image assets from the demo app', () => {
    for (const [file, source] of Object.entries(samples))
      expect(source, file).not.toMatch(/['"`]\/(?!\/)[^'"`]*\.(?:avif|gif|jpe?g|png|svg|webp)(?:[?#][^'"`]*)?['"`]/i)
  })
})
