import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const dist = join(process.cwd(), 'packages/aapm-theme/dist')
const json = (name: string) => JSON.parse(readFileSync(join(dist, name), 'utf8'))

function rgba(value: { components: number[], alpha?: number }) {
  return `#${[...value.components, ...(value.alpha === undefined ? [] : [value.alpha])]
    .map(component => Math.round(component * 255).toString(16).padStart(2, '0'))
    .join('')}`
}

describe('portable token exports', () => {
  it('keeps the legacy contract and exports resolved native values from the same semantic role keys', () => {
    const legacy = json('aapm-tokens.json')
    const native = json('aapm-native-tokens.json')
    expect(native.schemaVersion).toBe(1)
    for (const mode of ['light', 'dark']) {
      expect(native.colors[mode]).toEqual(Object.fromEntries(Object.entries(legacy[mode].color)
        .map(([key, token]) => [key, (token as { $value: string }).$value])))
    }
    expect(native.spacingUnit).toBe(Number.parseFloat(legacy.spacing.step.$value))
    expect(native.radius.card).toBe(Number.parseFloat(legacy.radius.card.$value))
    expect(native.fontFamily.sans).toBe('Inter')
  })

  it('generates structured DTCG color, dimension, duration, font, and layered shadow values', () => {
    const native = json('aapm-native-tokens.json')
    const dtcg = json('aapm-design-tokens.json')
    for (const mode of ['light', 'dark']) {
      const entries = Object.entries(dtcg[mode].color) as [string, { $type: string, $value: { colorSpace: string, components: number[], alpha?: number } }][]
      expect(entries.every(([, entry]) => entry.$type === 'color' && entry.$value.colorSpace === 'srgb')).toBe(true)
      expect(Object.fromEntries(entries.map(([key, entry]) => [key, rgba(entry.$value)]))).toEqual(native.colors[mode])
    }
    expect(dtcg.radius.card.$value).toEqual({ value: native.radius.card, unit: 'px' })
    expect(dtcg.duration.base.$value).toEqual({ value: native.motion.duration.base, unit: 'ms' })
    expect(dtcg.font.sans.$value).toContain('Inter Variable')
    expect(dtcg.dark.shadow.card.$value[0]).toMatchObject({
      inset: true,
      color: { colorSpace: 'srgb', components: [1, 1, 1], alpha: 0.04 },
      offsetX: { value: 0, unit: 'px' },
    })
  })
})
