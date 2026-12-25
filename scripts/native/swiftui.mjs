/** SwiftUI: Color, Spring, UnitCurve. Swift has no reader for SVG paths, so outlines use the plain form. */
import { lines, pascal, plainPath } from './shared.mjs'

const ms = n => n / 1000
const curve = ([x1, y1, x2, y2]) => `UnitCurve.bezier(startControlPoint: UnitPoint(x: ${x1}, y: ${y1}), endControlPoint: UnitPoint(x: ${x2}, y: ${y2}))`
const range = ([a, b]) => `(${a}, ${b})`

export function swiftui(spec, { banner, parsePath }) {
  const head = what => banner(what, ['//', ''])
  const color = v => `Color(aapm: 0x${v.slice(1, 7).toUpperCase()}${v.length > 7 ? `, opacity: ${+(Number.parseInt(v.slice(7), 16) / 255).toFixed(3)}` : ''})`
  const colorNames = Object.keys(spec.colors.light)
  const hues = Object.keys(spec.tones.light).map(hue => `tone${pascal(hue)}`)
  const scheme = s => lines([
    ...Object.entries(spec.colors[s]).map(([k, v]) => `${k}: ${color(v)}`),
    ...Object.entries(spec.tones[s]).map(([hue, tone]) => `tone${pascal(hue)}: AapmTone(${Object.entries(tone).map(([role, v]) => `${role}: ${color(v)}`).join(', ')})`),
  ], (entry, i) => `    ${entry}${i < colorNames.length + hues.length - 1 ? ',' : ''}`)
  const { duration, stagger, spring, easing } = spec.motion
  const { press, enter, shake, pull, loader } = spec.kit
  const { orbit, pure } = loader
  const accent = part => loader.accent.includes(part) ? ', accent: true' : ''
  const outline = d => `"${plainPath(parsePath, d)}"`

  return {
    'AapmTokens.swift': `${head('colours, radius, spacing and type for SwiftUI')}import SwiftUI

struct AapmTone {
  let bg, fg, border, dot: Color
}

/// Every AAPM colour. \`@Environment(\\.aapmColors)\` gives the ones of the light or dark mode around the view.
struct AapmColors {
${lines(colorNames, n => `  let ${n}: Color`)}
${lines(hues, n => `  let ${n}: AapmTone`)}

  static let light = AapmColors(
${scheme('light')}
  )

  static let dark = AapmColors(
${scheme('dark')}
  )
}

extension Color {
  fileprivate init(aapm hex: UInt32, opacity: Double = 1) {
    self.init(.sRGB, red: Double(hex >> 16 & 0xFF) / 255, green: Double(hex >> 8 & 0xFF) / 255, blue: Double(hex & 0xFF) / 255, opacity: opacity)
  }
}

enum AapmRadius {
${lines(Object.entries(spec.radius), ([k, v]) => `  static let ${k}: CGFloat = ${v}`)}
}

/// One spacing step; use multiples of it.
let aapmSpace: CGFloat = ${spec.spacing}

/// A step of the type scale, for \`.aapmFont(.base)\`.
struct AapmType {
  let size, line: CGFloat

${lines(Object.entries(spec.type), ([k, t]) => `  static let ${k} = AapmType(size: ${t.size}, line: ${t.line})`)}
}
`,
    'AapmMotion.swift': `${head('durations, easings and springs for SwiftUI')}import SwiftUI

/// Seconds.
enum AapmDuration {
${lines(Object.entries(duration), ([k, v]) => `  static let ${k} = ${ms(v)}`)}
}

enum AapmEasing {
${lines(Object.entries(easing), ([k, p]) => `  static let ${k} = ${curve(p)}`)}
}

/// Physical springs, for \`withAnimation(.spring(AapmSpring.settle))\`.
enum AapmSpring {
${lines(Object.entries(spring), ([k, s]) => `  static let ${k} = Spring(mass: ${s.mass}, stiffness: ${s.stiffness}, damping: ${s.damping})`)}
}

/// Seconds item \`index\` of \`count\` waits: ${ms(stagger.step)} apart, the whole list started within ${ms(stagger.cap)}.
func aapmStaggerDelay(_ index: Int, of count: Int) -> Double {
  count > 1 ? Double(index) * min(${ms(stagger.step)}, ${ms(stagger.cap)} / Double(count - 1)) : 0
}

enum Feel {
  static let pressScale: CGFloat = ${press.scale}
  static let enterRise: CGFloat = ${enter.rise}
  static let shake = ${ms(shake.duration)}
  static let shakeAmplitude: CGFloat = ${shake.amplitude}
  static let shakeSwings: [Double] = [${shake.swings.join(', ')}]
  static let shakeEasing = ${curve(shake.easing)}
  static let pullGive: CGFloat = ${pull.give}
  static let pullCoast: CGFloat = ${pull.coast}
}

/// One part of the emblem in its wave: late by \`delay\` seconds, from the first value to the second and back.
struct WaitPart {
  let path: Path
  let delay: Double
  let opacity: (Double, Double)
  var scale = (1.0, 1.0)
  var y = (0.0, 0.0)
  var origin = CGPoint.zero
  var accent = false
}

enum WaitOrbit {
  static let box: CGFloat = ${orbit.box}
  static let radius: CGFloat = ${orbit.radius}
  static let trackWidth: CGFloat = ${orbit.trackWidth}
  static let arcWidth: CGFloat = ${orbit.arcWidth}
  static let light = (from: CGPoint(x: ${orbit.light[0]}, y: ${orbit.light[0]}), to: CGPoint(x: ${orbit.light[1]}, y: ${orbit.light[1]}))
  static let emblem = CGPoint(x: ${orbit.emblem.x}, y: ${orbit.emblem.y})
  static let emblemScale: CGFloat = ${orbit.emblem.scale}
  static let still = ${orbit.still.toFixed(1)}
  static let spin = ${ms(orbit.spin.duration)}
  static let spinDegrees = ${orbit.spin.degrees}
  static let arc = ${ms(orbit.arc.duration)}
  static let arcEasing = ${curve(orbit.arc.easing)}
  static let arcLength: [Double] = [${orbit.arc.length.join(', ')}]
  static let arcStart: [Double] = [${orbit.arc.start.join(', ')}]
  static let breathe = ${ms(orbit.breathe.duration)}
  static let breatheScale = ${orbit.breathe.scale}
  static let wave = ${ms(orbit.wave.duration)}
  static let parts = [
${lines(Object.entries(orbit.wave.parts), ([k, p]) => `    WaitPart(path: AapmMark.${k}, delay: ${ms(p.delay)}, opacity: (1, ${p.opacity})${accent(k)}),`)}
  ]
}

enum WaitPure {
  static let box = CGRect(x: ${pure.box[0]}, y: ${pure.box[1]}, width: ${pure.box[2]}, height: ${pure.box[3]})
  static let duration = ${ms(pure.duration)}
  static let peak = ${pure.peak}
  static let parts = [
${lines(Object.entries(pure.parts), ([k, p]) => `    WaitPart(path: AapmMark.${k}, delay: ${ms(p.delay)}, opacity: ${range(p.opacity)}, scale: ${range(p.scale)}, y: ${range(p.y)}, origin: CGPoint(x: ${p.origin[0]}, y: ${p.origin[1]})${accent(k)}),`)}
  ]
}

let waitEasing = ${curve(loader.easing)}
`,
    'AapmOutlines.swift': `${head('the emblem and the icon outlines')}import SwiftUI

/// An outline on a 24 grid, as path data with absolute M, L, C and Z only. Stroke outlines are drawn as lines, solid ones
/// are filled.
struct AapmOutline: Equatable {
  let path: String
  var solid = false
}

enum AapmGlyph {
${lines(Object.entries(spec.glyphs), ([k, d]) => `  static let ${k} = AapmOutline(path: ${outline(d)})`)}
}

enum AapmShape {
${lines(Object.entries(spec.shapes), ([k, d]) => `  static let ${k} = AapmOutline(path: ${outline(d)}, solid: true)`)}
}

enum AapmMark {
${lines(Object.entries(spec.mark), ([k, d]) => `  static let ${k} = Path(aapm: ${outline(d)})`)}
}
`,
  }
}
