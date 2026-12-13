import { parseColor, splitTop } from './theme-values.mjs'

const token = ($type, $value) => ({ $type, $value })
const map = (obj, transform) => Object.fromEntries(Object.entries(obj).map(([key, value]) => [key, transform(value)]))
const json = obj => `${JSON.stringify(obj, null, 2)}\n`
const pixels = value => ({ value, unit: 'px' })

function srgb(value) {
  const color = parseColor(value)
  if (!color || ![color.r, color.g, color.b, color.a].every(component => Number.isFinite(component) && component >= 0 && component <= 1))
    throw new Error(`Cannot export DTCG color: ${value}`)
  const { r, g, b, a } = color
  return { colorSpace: 'srgb', components: [r, g, b], ...(a !== 1 ? { alpha: a } : {}) }
}

function shadow(value) {
  return splitTop(value).map((layer) => {
    const parts = layer.trim().split(/\s+/)
    const inset = parts[0] === 'inset'
    if (inset)
      parts.shift()
    const dimensions = []
    while (dimensions.length < 4 && /^-?(?:\d*\.)?\d+(?:px|rem)?$/.test(parts[0] ?? '')) {
      const length = parts.shift()
      const unit = length.endsWith('rem') ? 'rem' : 'px'
      if (Number(length) !== 0 && !length.endsWith(unit))
        throw new Error(`Shadow dimensions must use px or rem: ${layer}`)
      dimensions.push({ value: Number.parseFloat(length), unit })
    }
    if (dimensions.length < 2 || !parts.length)
      throw new Error(`Cannot export DTCG shadow: ${layer}`)
    const [offsetX, offsetY, blur = pixels(0), spread = pixels(0)] = dimensions
    return { color: srgb(parts.join(' ')), offsetX, offsetY, blur, spread, ...(inset ? { inset: true } : {}) }
  })
}

export function buildPortableTokens(model, version) {
  const colorGroup = obj => map(obj, value => token('color', srgb(value)))
  const schemes = Object.fromEntries(['light', 'dark'].map(mode => [mode, {
    color: colorGroup(model.colors[mode]),
    tone: map(model.tones[mode], colorGroup),
    shadow: map(model.shadow[mode], value => token('shadow', shadow(value))),
  }]))
  return {
    'aapm-native-tokens.json': json({
      schemaVersion: 1,
      version,
      colors: model.colors,
      tones: model.tones,
      palette: model.palette,
      spacingUnit: model.spacing,
      radius: model.radius,
      fontFamily: { sans: model.font.sans, display: model.font.display },
      motion: model.motion,
    }),
    'aapm-design-tokens.json': json({
      $description: `AAPM ${version} · Design Tokens Format Module 2025.10. Generated; do not edit.`,
      ...schemes,
      palette: colorGroup(model.palette),
      radius: map(model.radius, value => token('dimension', pixels(value))),
      spacing: { step: token('dimension', pixels(model.spacing)) },
      font: map(model.font.stack, value => token('fontFamily', value.split(',').map(font => font.trim().replace(/^['"]|['"]$/g, '')))),
      duration: map(model.motion.duration, value => token('duration', { value, unit: 'ms' })),
      easing: map(model.motion.easing, value => token('cubicBezier', value)),
      z: map(model.z, value => token('number', value)),
    }),
  }
}
