/** Jetpack Compose: Color, Dp, TextStyle, SpringSpec. The outlines stay SVG path data; Android reads them itself. */
import { argb, lines } from './shared.mjs'

const f = n => `${n}f`
const floats = list => `floatArrayOf(${list.map(f).join(', ')})`
const easing = p => `CubicBezierEasing(${p.map(f).join(', ')})`

/** Compose has no damping coefficient and a mass of 1: the same curve from the ratio and from stiffness per mass. */
export function composeSpring({ stiffness, damping, mass }) {
  return { dampingRatio: +(damping / (2 * Math.sqrt(stiffness * mass))).toFixed(5), stiffness: stiffness / mass }
}

export function compose(spec, { banner }) {
  const head = what => `${banner(what, ['//', ''])}package id.co.aapm.theme\n\n`
  const colorNames = Object.keys(spec.colors.light)
  const hues = Object.keys(spec.tones.light)
  const scheme = s => `${lines(Object.entries(spec.colors[s]), ([k, v]) => `    ${k} = Color(${argb(v)}),`)}
    tones = AapmTones(
${lines(Object.entries(spec.tones[s]), ([k, t]) => `      ${k} = AapmTone(${Object.entries(t).map(([role, v]) => `${role} = Color(${argb(v)})`).join(', ')}),`)}
    ),`
  const { duration, stagger, spring } = spec.motion
  const { press, enter, shake, pull, loader } = spec.kit
  const { orbit, pure } = loader
  const accent = part => loader.accent.includes(part) ? ', accent = true' : ''

  return {
    'AapmTokens.kt': `${head('colours, radius, spacing and type for Jetpack Compose')}import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Immutable
class AapmTone(val bg: Color, val fg: Color, val border: Color, val dot: Color)

@Immutable
class AapmTones(
${lines(hues, h => `  val ${h}: AapmTone,`)}
)

@Immutable
class AapmColors(
${lines(colorNames, n => `  val ${n}: Color,`)}
  val tones: AapmTones,
)

val AapmLightColors =
  AapmColors(
${scheme('light')}
  )

val AapmDarkColors =
  AapmColors(
${scheme('dark')}
  )

object AapmRadius {
${lines(Object.entries(spec.radius), ([k, v]) => `  val ${k} = ${v}.dp`)}
}

/** One spacing step; use multiples of it. */
val AapmSpace = ${spec.spacing}.dp

/** Sizes and line heights. The families come from [AapmTheme]: ${spec.font.sans} for text, ${spec.font.display} for display figures. */
object AapmType {
${lines(Object.entries(spec.type), ([k, t]) => `  val ${k} = TextStyle(fontSize = ${t.size}.sp, lineHeight = ${t.line}.sp)`)}

  val body = FontWeight.Normal
  val label = FontWeight.Medium
  val heading = FontWeight.SemiBold
}
`,
    'AapmMotion.kt': `${head('durations, easings and springs for Jetpack Compose')}import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.Easing
import androidx.compose.animation.core.SpringSpec
import androidx.compose.animation.core.spring

/** Milliseconds. */
object AapmDuration {
${lines(Object.entries(duration), ([k, v]) => `  const val ${k} = ${v}`)}
}

object AapmEasing {
${lines(Object.entries(spec.motion.easing), ([k, p]) => `  val ${k}: Easing = ${easing(p)}`)}
}

/** Physical springs. Pass the start speed to \`animateTo(initialVelocity = …)\` when a finger lets go. */
object AapmSpring {
${lines(Object.entries(spring), ([k, s]) => {
  const c = composeSpring(s)
  return `  /** stiffness ${s.stiffness}, damping ${s.damping}, mass ${s.mass} */
  fun <T> ${k}(visibilityThreshold: T? = null): SpringSpec<T> =
    spring(dampingRatio = ${f(c.dampingRatio)}, stiffness = ${f(c.stiffness)}, visibilityThreshold)
`
}).trimEnd()}
}

/** Milliseconds item [index] of [count] waits: ${stagger.step} apart, the whole list started within ${stagger.cap}. */
fun aapmStaggerDelay(index: Int, count: Int): Int =
  if (count > 1) (index * minOf(${f(stagger.step)}, ${f(stagger.cap)} / (count - 1))).toInt() else 0

internal object Feel {
  const val PRESS_SCALE = ${f(press.scale)}
  const val ENTER_RISE = ${f(enter.rise)}
  const val SHAKE_MS = ${shake.duration}
  const val SHAKE_AMPLITUDE = ${f(shake.amplitude)}
  val shakeSwings = ${floats(shake.swings)}
  val shakeEasing: Easing = ${easing(shake.easing)}
  const val PULL_GIVE = ${f(pull.give)}
  const val PULL_COAST = ${f(pull.coast)}
}

/** Where one part of the emblem is in its wave: [delay] ms late, from the first value to the second and back. */
internal class WaitPart(
  val path: String,
  val delay: Int,
  val opacity: FloatArray,
  val scale: FloatArray = floatArrayOf(1f, 1f),
  val y: FloatArray = floatArrayOf(0f, 0f),
  val origin: FloatArray = floatArrayOf(0f, 0f),
  val accent: Boolean = false,
)

internal object Wait {
  val easing: Easing = ${easing(loader.easing)}

  object Orbit {
    const val BOX = ${f(orbit.box)}
    const val RADIUS = ${f(orbit.radius)}
    const val TRACK_WIDTH = ${f(orbit.trackWidth)}
    const val ARC_WIDTH = ${f(orbit.arcWidth)}
    const val LIGHT_FROM = ${f(orbit.light[0])}
    const val LIGHT_TO = ${f(orbit.light[1])}
    const val EMBLEM_X = ${f(orbit.emblem.x)}
    const val EMBLEM_Y = ${f(orbit.emblem.y)}
    const val EMBLEM_SCALE = ${f(orbit.emblem.scale)}
    const val STILL = ${f(orbit.still)}
    const val SPIN_MS = ${orbit.spin.duration}
    const val SPIN_DEGREES = ${f(orbit.spin.degrees)}
    const val ARC_MS = ${orbit.arc.duration}
    val arcEasing: Easing = ${easing(orbit.arc.easing)}
    val arcLength = ${floats(orbit.arc.length)}
    val arcStart = ${floats(orbit.arc.start)}
    const val BREATHE_MS = ${orbit.breathe.duration}
    const val BREATHE_SCALE = ${f(orbit.breathe.scale)}
    const val WAVE_MS = ${orbit.wave.duration}
    val parts =
      listOf(
${lines(Object.entries(orbit.wave.parts), ([k, p]) => `        WaitPart(MARK_${k.toUpperCase()}, ${p.delay}, floatArrayOf(1f, ${f(p.opacity)})${accent(k)}),`)}
      )
  }

  object Pure {
    const val X = ${f(pure.box[0])}
    const val Y = ${f(pure.box[1])}
    const val WIDTH = ${f(pure.box[2])}
    const val HEIGHT = ${f(pure.box[3])}
    const val MS = ${pure.duration}
    const val PEAK = ${f(pure.peak)}
    val parts =
      listOf(
${lines(Object.entries(pure.parts), ([k, p]) => `        WaitPart(MARK_${k.toUpperCase()}, ${p.delay}, ${[p.opacity, p.scale, p.y, p.origin].map(floats).join(', ')}${accent(k)}),`)}
      )
  }
}
`,
    'AapmOutlines.kt': `${head('the emblem and the icon outlines')}import androidx.compose.runtime.Immutable

/** An outline on a 24 grid. Stroke outlines are drawn as lines, solid ones are filled. */
@Immutable
class AapmOutline(val path: String, val solid: Boolean = false)

object AapmGlyph {
${lines(Object.entries(spec.glyphs), ([k, d]) => `  val ${k} = AapmOutline("${d}")`)}
}

object AapmShape {
${lines(Object.entries(spec.shapes), ([k, d]) => `  val ${k} = AapmOutline("${d}", solid = true)`)}
}

${lines(Object.entries(spec.mark), ([k, d]) => `internal const val MARK_${k.toUpperCase()} =\n  "${d}"`)}
`,
  }
}
