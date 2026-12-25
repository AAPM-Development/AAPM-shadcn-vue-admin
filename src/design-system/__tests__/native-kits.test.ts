import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { staggerDelay } from '@/components/aapm/motion/words/play'
import { flatten, parsePath, resample } from '@/components/aapm/motion/words/shape'
import { springAt, springDuration, SPRINGS } from '@/components/aapm/motion/words/spring'

/* eslint-disable antfu/no-import-dist -- the generated files are what is tested */
import * as rnMotion from '../../../packages/aapm-theme/dist/native/react-native/motion'
import * as rnOutlines from '../../../packages/aapm-theme/dist/native/react-native/outlines'
import * as rnTokens from '../../../packages/aapm-theme/dist/native/react-native/tokens'
/* eslint-enable antfu/no-import-dist */
import kit from '../../../packages/aapm-theme/src/motion-words/kit.json'
import motion from '../../../packages/aapm-theme/src/motion-words/motion.json'
import { plainPath } from '../../../scripts/native/shared.mjs'

/**
 * The native kits are compiled elsewhere (Android Studio, Xcode, Visual Studio). What can go wrong here is a number:
 * these read the generated files back and hold them against the sources the web uses.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8').replace(/\r\n/g, '\n')
const native = (file: string) => read(`packages/aapm-theme/dist/native/${file}`)
const tokens = JSON.parse(read('packages/aapm-theme/dist/aapm-native-tokens.json')) as {
  colors: Record<'light' | 'dark', Record<string, string>>
  tones: Record<'light' | 'dark', Record<string, Record<string, string>>>
  radius: Record<string, number>
  spacingUnit: number
}
const compose = { tokens: native('compose/AapmTokens.kt'), motion: native('compose/AapmMotion.kt') }
const swift = { tokens: native('swiftui/AapmTokens.swift'), motion: native('swiftui/AapmMotion.swift') }
const flutter = { tokens: native('flutter/lib/src/tokens.dart'), motion: native('flutter/lib/src/motion.dart') }
const wpf = { tokens: native('wpf/AapmTokens.cs'), motion: native('wpf/AapmMotion.cs') }

const pascal = (name: string) => name[0]!.toUpperCase() + name.slice(1)
const numbers = (text: string) => (text.match(/-?\d*\.?\d+/g) ?? []).map(Number)
const springs = Object.entries(SPRINGS)
/** The part of a file from one marker to the next. */
function between(text: string, from: string, to: string) {
  const start = text.indexOf(from)
  expect(start, from).toBeGreaterThan(-1)
  return text.slice(start, text.indexOf(to, start + from.length))
}

describe('springs of the native kits', () => {
  it('are the physical numbers where the platform takes them', () => {
    expect(rnMotion.SPRING).toEqual(motion.spring)
    for (const [name, s] of springs) {
      expect(swift.motion).toContain(`static let ${name} = Spring(mass: ${s.mass}, stiffness: ${s.stiffness}, damping: ${s.damping})`)
      expect(flutter.motion).toContain(`static const ${name} = SpringDescription(mass: ${s.mass}, stiffness: ${s.stiffness}, damping: ${s.damping});`)
    }
  })

  it.each(springs)('%s: the damping ratio for Compose gives the same curve', (name, s) => {
    const call = new RegExp(String.raw`fun <T> ${name}\([^=]*=[^=]*=\s*spring\(dampingRatio = ([\d.]+)f, stiffness = ([\d.]+)f`).exec(compose.motion)!
    const [ratio, stiffness] = [Number(call[1]), Number(call[2])]
    // Compose: mass 1, damping = 2 * ratio * sqrt(stiffness).
    const inCompose = { mass: 1, stiffness, damping: 2 * ratio * Math.sqrt(stiffness) }
    for (let t = 0; t < 0.7; t += 0.01)
      expect(springAt(inCompose, t)).toBeCloseTo(springAt(s, t), 4)
  })

  it.each(springs.map(([name, s], i) => [name, s, i] as const))('%s: the samples for WPF follow the solver', (name, s, i) => {
    const durations = numbers(between(wpf.motion, 'int[] Durations = {', '}').split('{')[1]!)
    expect(durations[i]).toBe(springDuration(s))
    const flat = numbers(between(wpf.motion, `// ${name}: `, '},').split('{')[1]!)
    const stops = Array.from({ length: flat.length / 2 }, (_, k) => [flat[k * 2]!, flat[k * 2 + 1]!] as const)
    expect(stops[0]).toEqual([0, 0])
    expect(stops.at(-1)).toEqual([1, 1])
    for (let x = 0.005; x < 1; x += 0.005) {
      const k = stops.findIndex(stop => stop[0] >= x)
      const [[x0, y0], [x1, y1]] = [stops[k - 1]!, stops[k]!]
      const played = y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
      expect(Math.abs(played - springAt(s, (x * springDuration(s)) / 1000)), `at ${x}`).toBeLessThan(0.004)
    }
  })
})

describe('durations, easings and stagger of the native kits', () => {
  it('are in the unit of each platform', () => {
    expect(rnMotion.DURATION).toEqual(motion.duration)
    for (const [name, ms] of Object.entries(motion.duration)) {
      expect(compose.motion).toContain(`const val ${name} = ${ms}\n`)
      expect(swift.motion).toContain(`static let ${name} = ${ms / 1000}\n`)
      expect(flutter.motion).toContain(`static const ${name} = Duration(milliseconds: ${ms});`)
      expect(wpf.motion).toContain(`public const int ${pascal(name)} = ${ms};`)
    }
  })

  it('keep the control points', () => {
    expect(rnMotion.EASING).toEqual(motion.easing)
    for (const [name, points] of Object.entries(motion.easing)) {
      const line = (text: string, start: string) => numbers(between(text, start, '\n').slice(start.length).replace(/[xy]:/g, ''))
      expect(line(compose.motion, `val ${name}: Easing = `)).toEqual(points)
      expect(line(swift.motion, `static let ${name} = UnitCurve.bezier`)).toEqual(points)
      expect(line(flutter.motion, `static const ${name} = Cubic`)).toEqual(points)
      expect(line(wpf.motion, `KeySpline ${pascal(name)} = `)).toEqual(points)
    }
  })

  it('wait like the web', () => {
    for (const [index, count] of [[0, 1], [2, 3], [49, 50]] as const)
      expect(rnMotion.staggerDelay(index, count)).toBeCloseTo(staggerDelay(index, count))
    const { step, cap } = motion.stagger
    expect(compose.motion).toContain(`minOf(${step}f, ${cap}f / (count - 1))`)
    expect(swift.motion).toContain(`min(${step / 1000}, ${cap / 1000} / Double(count - 1))`)
    expect(flutter.motion).toContain(`min(${step * 1000}, ${cap * 1000} / (count - 1))`)
    expect(wpf.motion).toContain(`Math.Min(${step}.0, ${cap}.0 / (count - 1))`)
  })
})

describe('tokens of the native kits', () => {
  const argb = (hex: string) => `0x${`${hex.slice(7) || 'ff'}${hex.slice(1, 7)}`.toUpperCase()}`

  it.each(['light', 'dark'] as const)('every %s colour is the one of the web, alpha included', (scheme) => {
    const next = scheme === 'light' ? 'dark' : 'light'
    const parts = {
      compose: compose.tokens.split('val AapmDarkColors')[scheme === 'light' ? 0 : 1]!,
      flutter: between(flutter.tokens, `static const ${scheme} = AapmColors(`, '\n  );'),
      swift: between(swift.tokens, `static let ${scheme} = AapmColors(`, '\n  )'),
      wpf: between(wpf.tokens, `Dictionary<string, uint> ${pascal(scheme)} =`, '};'),
    }
    expect(parts.flutter).not.toContain(` ${next} =`)
    const inSwift = (hex: string) => {
      const alpha = hex.slice(7) && `, opacity: ${+(Number.parseInt(hex.slice(7), 16) / 255).toFixed(3)}`
      return `Color(aapm: 0x${hex.slice(1, 7).toUpperCase()}${alpha})`
    }
    expect(rnTokens.COLORS[scheme]).toEqual(tokens.colors[scheme])
    expect(rnTokens.TONES[scheme]).toEqual(tokens.tones[scheme])
    for (const [name, hex] of Object.entries(tokens.colors[scheme])) {
      expect(parts.compose).toContain(`    ${name} = Color(${argb(hex)}),`)
      expect(parts.flutter).toContain(`    ${name}: Color(${argb(hex)}),`)
      expect(parts.swift).toContain(`    ${name}: ${inSwift(hex)}`)
      expect(parts.wpf).toContain(`{ "Aapm${pascal(name)}", ${argb(hex)} },`)
    }
    for (const [hue, tone] of Object.entries(tokens.tones[scheme])) {
      const roles = Object.entries(tone)
      expect(parts.compose).toContain(`${hue} = AapmTone(${roles.map(([role, hex]) => `${role} = Color(${argb(hex)})`).join(', ')})`)
      expect(parts.flutter).toContain(`tone${pascal(hue)}: AapmTone(${roles.map(([role, hex]) => `${role}: Color(${argb(hex)})`).join(', ')})`)
      expect(parts.swift).toContain(`tone${pascal(hue)}: AapmTone(${roles.map(([role, hex]) => `${role}: ${inSwift(hex)}`).join(', ')})`)
      for (const [role, hex] of roles)
        expect(parts.wpf).toContain(`{ "AapmTone${pascal(hue)}${pascal(role)}", ${argb(hex)} },`)
    }
  })

  it('radius, spacing and type agree on every platform', () => {
    expect(rnTokens.RADIUS).toEqual(tokens.radius)
    expect(rnTokens.SPACE).toBe(tokens.spacingUnit)
    for (const [name, px] of Object.entries(tokens.radius)) {
      expect(compose.tokens).toContain(`val ${name} = ${px}.dp`)
      expect(swift.tokens).toContain(`static let ${name}: CGFloat = ${px}\n`)
      expect(flutter.tokens).toContain(`static const double ${name} = ${px};`)
      expect(wpf.tokens).toContain(`CornerRadius ${pascal(name)} = new CornerRadius(${px});`)
    }
    // Tailwind's text-sm and the app's own text-page (src/assets/index.css).
    expect(rnTokens.TYPE.sm).toEqual({ fontSize: 14, lineHeight: 20 })
    expect(rnTokens.TYPE.page).toEqual({ fontSize: 24, lineHeight: 32 })
    for (const [name, { fontSize, lineHeight }] of Object.entries(rnTokens.TYPE)) {
      expect(compose.tokens).toContain(`val ${name} = TextStyle(fontSize = ${fontSize}.sp, lineHeight = ${lineHeight}.sp)`)
      expect(swift.tokens).toContain(`static let ${name} = AapmType(size: ${fontSize}, line: ${lineHeight})`)
      expect(flutter.tokens).toContain(`static const ${name} = TextStyle(fontSize: ${fontSize}, height: ${lineHeight} / ${fontSize});`)
      expect(wpf.tokens).toContain(`public const double ${pascal(name)} = ${fontSize};\n        public const double ${pascal(name)}Line = ${lineHeight};`)
    }
  })
})

describe('the loader of the native kits', () => {
  const { orbit, pure, easing } = kit.loader
  const s = (ms: number) => `${ms / 1000}s`
  const bezier = (points: number[]) => `cubic-bezier(${points.join(', ')})`

  it('has the timing and the geometry of the web loader (wait.css, WaitRing.vue)', () => {
    const css = read('src/assets/motion/wait.css').replace(/\s+/g, ' ')
    const vue = read('src/components/aapm/kit/WaitRing.vue')
    expect(css).toContain(`wait-spin ${s(orbit.spin.duration)} linear`)
    expect(css).toContain(`rotate(${orbit.spin.degrees}deg)`)
    expect(css).toContain(`wait-arc ${s(orbit.arc.duration)} ${bezier(orbit.arc.easing)}`)
    for (const [i, length] of orbit.arc.length.entries())
      expect(css).toContain(`stroke-dasharray: ${length} 200; stroke-dashoffset: ${-orbit.arc.start[i]! || 0};`)
    expect(css).toContain(`stroke-dasharray: ${orbit.still} 200; }`)
    expect(css).toContain(`wait-breathe ${s(orbit.breathe.duration)} ${bezier(easing)}`)
    expect(css).toContain(`scale(${orbit.breathe.scale})`)
    expect(css).toContain(`wait-wave ${s(orbit.wave.duration)} ${bezier(easing)}`)
    expect(css).toContain(`@keyframes wait-wave { 50% { opacity: ${orbit.wave.parts.outer.opacity}; } }`)
    expect(css).toContain(`@keyframes wait-wave-head { 50% { opacity: ${orbit.wave.parts.head.opacity}; } }`)
    expect(css).toContain(`wait-pure-outer ${s(pure.duration)} ${bezier(easing)}`)
    const [orbitCss, pureCss] = css.split('[data-kind=\'pure\']')
    for (const [name, part] of Object.entries(pure.parts)) {
      const at = (i: 0 | 1) => (part.scale[0] === part.scale[1] ? `translateY(${part.y[i]}px)` : `scale(${part.scale[i]})`)
      expect(css).toContain(`@keyframes wait-pure-${name} { 0%, 100% { opacity: ${part.opacity[0]}; transform: ${at(0)}; } ${pure.peak * 100}% { opacity: ${part.opacity[1]}; transform: ${at(1)}; } }`)
      expect(css).toContain(`transform-origin: ${part.origin.map(n => `${n}px`).join(' ')}`)
      if (part.delay)
        expect(pureCss).toMatch(new RegExp(String.raw`\[data-part='${name}'\] \{[^}]*animation-delay: ${s(part.delay)}`))
    }
    for (const [name, { delay }] of Object.entries(orbit.wave.parts).filter(([, part]) => part.delay))
      expect(orbitCss).toMatch(new RegExp(String.raw`\[data-part='${name}'\] \{[^}]*animation-delay: ${s(delay)}`))
    expect(vue).toContain(`viewBox="0 0 ${orbit.box} ${orbit.box}"`)
    expect(vue).toContain(`r="${orbit.radius}" class="wait-track" stroke-width="${orbit.trackWidth}"`)
    expect(vue).toContain(`:stroke="light" stroke-width="${orbit.arcWidth}"`)
    expect(vue).toContain(`x1="${orbit.light[0]}" y1="${orbit.light[0]}" x2="${orbit.light[1]}" y2="${orbit.light[1]}"`)
    expect(vue).toContain(`translate(${orbit.emblem.x} ${orbit.emblem.y}) scale(.8)`)
    expect(orbit.emblem.scale).toBe(0.8)
    expect(vue).toContain(`viewBox="${pure.box.join(' ')}"`)
  })

  it('reaches every platform with those numbers', () => {
    expect(rnMotion.LOADER).toEqual(kit.loader)
    for (const [name, part] of Object.entries(pure.parts)) {
      const values = [...part.opacity, ...part.scale, ...part.y, ...part.origin]
      const row = (text: string, start: string) => numbers(between(text, start, '\n').slice(start.length).replace(/([\d.])f\b/g, '$1'))
      expect(row(between(compose.motion, 'object Pure', '\n  }\n'), `WaitPart(MARK_${name.toUpperCase()}, `)).toEqual([part.delay, ...values])
      expect(row(between(flutter.motion, 'class WaitPure', '\n}'), `WaitPart(AapmMark.${name}, `)).toEqual([part.delay, ...values])
      expect(row(between(swift.motion, 'enum WaitPure', '\n}'), `WaitPart(path: AapmMark.${name}, `)).toEqual([part.delay / 1000, ...values])
      expect(row(between(wpf.motion, 'class WaitPure', '\n    }'), `WaitPart(AapmMark.${pascal(name)}, `)).toEqual([part.delay, ...values])
    }
  })
})

describe('shapes of the native kits', () => {
  it('sends React Native the morph of the web, as worklets', () => {
    const copy = native('react-native/shape.ts')
    expect(copy.startsWith('\'worklet\'\n')).toBe(true)
    expect(copy.endsWith(read('src/components/aapm/motion/words/shape.ts'))).toBe(true)
  })

  it('draws the same outlines after rewriting them for Swift and Dart', () => {
    const outlines = [...Object.values(rnOutlines.GLYPHS), ...Object.values(rnOutlines.SHAPES)].map(o => o.path)
    for (const d of [...outlines, ...Object.values(rnOutlines.MARK)]) {
      const plain = plainPath(parsePath, d)
      expect(plain).toMatch(/^[MLCZ\-\d. ]+$/)
      expect(native('swiftui/AapmOutlines.swift')).toContain(`"${plain}"`)
      expect(native('flutter/lib/src/outlines.dart')).toContain(`'${plain}'`)
      const [before, after] = [flatten(d), flatten(plain)]
      expect(after.map(sub => sub.closed)).toEqual(before.map(sub => sub.closed))
      for (const [i, sub] of before.entries()) {
        const [a, b] = [sub, after[i]!].map(({ points, closed }) => resample(points, 60, closed)) as [ReturnType<typeof resample>, ReturnType<typeof resample>]
        expect(Math.max(...a.map((p, k) => Math.hypot(p.x - b[k]!.x, p.y - b[k]!.y))), d).toBeLessThan(0.05)
      }
    }
  })

  it('dyes every ribbon in the colours of ribbon.ts', () => {
    const triples = (text: string) => [...text.matchAll(/([01]?\.\d+)f?,\s*([01]?\.\d+)f?,\s*([01]?\.\d+)/g)].map(m => m.slice(1).map(Number).join(' '))
    const web = between(read('src/components/aapm/shell/ribbon.ts'), 'vec3 brand(', 'return mix(c, sun')
    const palette = triples(web)
    expect(palette).toHaveLength(6)
    for (const file of ['compose/AapmRibbon.kt', 'swiftui/AapmRibbon.metal', 'flutter/lib/src/ribbon.dart', 'wpf/AapmRibbon.cs']) {
      // Kotlin fills its first colour channel by channel.
      expect(triples(native(file).replace(/\n\s*dye\[\d\] =/g, ',')), file).toEqual(expect.arrayContaining(palette))
    }
  })
})
