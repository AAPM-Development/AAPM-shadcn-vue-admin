package id.co.aapm.theme

import android.graphics.Canvas as AndroidCanvas
import android.graphics.Paint
import android.graphics.RuntimeShader
import android.os.Build
import androidx.annotation.RequiresApi
import androidx.compose.animation.core.withInfiniteAnimationFrameNanos
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Spacer
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.toArgb
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.pow
import kotlin.math.sin

/**
 * The AAPM ribbon behind a sign-in card: the web's ribbon.ts on Android. While [busy] the silk flows faster and light
 * runs along it. [tone] wears one app's colour instead of the brand's.
 *
 * Android 13 and later run the web's own shader. Android 10 to 12 draw the same silk without its fibres. Older phones
 * leave the ground plain. It comes to rest after 15 seconds and stands still under reduced motion; it is decoration and
 * says nothing to a screen reader.
 */
@Composable
fun AapmRibbon(modifier: Modifier = Modifier, busy: Boolean = false, tone: Color? = null) {
  if (Build.VERSION.SDK_INT < 29) {
    Spacer(modifier)
    return
  }
  val reduced = LocalReducedMotion.current
  val dark = AapmTheme.colors.background.luminance() < 0.5f
  val waiting by rememberUpdatedState(busy)
  val silk = remember { Silk() }
  var picture by remember { mutableIntStateOf(0) }
  LaunchedEffect(reduced, busy) {
    if (reduced) {
      silk.settle()
      picture++
      return@LaunchedEffect
    }
    var last = 0L
    var awake = 0f
    while (silk.pace > 0.01f || awake < REST) {
      withInfiniteAnimationFrameNanos { now ->
        // Soft silk needs no more than 30 pictures a second.
        if (last == 0L) last = now
        else if (now - last > 30_000_000L) {
          val step = ((now - last) / 1e9f).coerceAtMost(0.1f)
          last = now
          awake = if (waiting) 0f else awake + step
          silk.advance(step, waiting, asleep = awake >= REST)
          picture++
        }
      }
    }
  }
  Canvas(modifier) {
    picture
    drawIntoCanvas { silk.draw(it.nativeCanvas, size.width, size.height, dark, tone) }
  }
}

private const val REST = 15f
private const val HURRY = 3.4f
private const val LAP = 1.7f
private const val LAP_FROM = -0.15f
private const val LAP_TO = 1.65f
private const val LONG = 150
private const val WIDE = 24

private class Silk {
  var pace = 1f
    private set

  private var clock = 6f
  private var opened = 0f
  private var rush = 0f
  private var head = LAP_FROM

  private val count = (LONG + 1) * (WIDE + 1)
  private val places = FloatArray(count * 2)
  private val along = FloatArray(count * 2)
  private val shades = IntArray(count)
  private val corners = ShortArray(LONG * WIDE * 6)
  private val paint = Paint()
  private val shader: Any? = if (Build.VERSION.SDK_INT >= 33) RuntimeShader(SILK) else null
  private val dye = FloatArray(3)

  init {
    var at = 0
    for (i in 0 until LONG) {
      for (j in 0 until WIDE) {
        val a = i * (WIDE + 1) + j
        val b = a + WIDE + 1
        for (corner in intArrayOf(a, b, a + 1, a + 1, b, b + 1)) corners[at++] = corner.toShort()
      }
    }
  }

  fun settle() {
    opened = 1f
    rush = 0f
  }

  fun advance(step: Float, busy: Boolean, asleep: Boolean) {
    fun ease(rate: Float) = (step * rate).coerceAtMost(1f)
    if (busy && rush < 0.01f) head = LAP_FROM
    pace += ((if (busy) HURRY else if (asleep) 0f else 1f) - pace) * ease(if (busy) 4f else 1.5f)
    clock += step * pace
    opened = (opened + step / 1.8f).coerceAtMost(1f)
    rush += ((if (busy) 1f else 0f) - rush) * ease(5f)
    // The light finishes its lap before it leaves, so a short wait never cuts it in half.
    if (rush > 0.01f) {
      head += step * (LAP_TO - LAP_FROM) / LAP
      if (head > LAP_TO) head = LAP_FROM
    }
  }

  fun draw(canvas: AndroidCanvas, width: Float, height: Float, dark: Boolean, tone: Color?) {
    val shown = (1f - (1f - opened).pow(3)) * 1.25f
    if (Build.VERSION.SDK_INT >= 33) {
      paint.shader = (shader as RuntimeShader).also { dress(it, shown, dark, tone) }
      weave(width, height) { _, _, _ -> 0 }
    } else {
      weave(width, height) { u, v, turn -> shade(u, v, turn, shown, dark, tone) }
    }
    canvas.drawVertices(
      AndroidCanvas.VertexMode.TRIANGLES,
      places.size, places, 0,
      if (shader == null) null else along, 0,
      if (shader == null) shades else null, 0,
      corners, 0, corners.size,
      paint,
    )
  }

  @RequiresApi(33)
  private fun dress(shader: RuntimeShader, shown: Float, dark: Boolean, tone: Color?) {
    shader.setFloatUniform("t", clock)
    shader.setFloatUniform("shown", shown)
    shader.setFloatUniform("dark", if (dark) 1f else 0f)
    shader.setFloatUniform("own", if (tone == null) 0f else 1f)
    shader.setFloatUniform("rush", rush)
    shader.setFloatUniform("head", head)
    val worn = tone ?: Color.Black
    shader.setFloatUniform("tone", worn.red, worn.green, worn.blue)
  }

  /** The web's vertex shader. Texture coordinates carry the place on the ribbon to the paint's own shader. */
  private inline fun weave(width: Float, height: Float, colour: (u: Float, v: Float, turn: Float) -> Int) {
    val aspect = width / height
    val w = max(aspect, 1.5f)
    val broad = 0.72f + 0.28f * smooth(0.5f, 1.6f, aspect)
    var i = 0
    for (long in 0..LONG) {
      val u = long / LONG.toFloat()
      val x = pathX(u, w)
      val y = pathY(u)
      var dx = pathX(u + 0.004f, w) - pathX(u - 0.004f, w)
      var dy = pathY(u + 0.004f) - pathY(u - 0.004f)
      val length = hypot(dx, dy)
      dx /= length
      dy /= length
      val half = (0.50f + 0.16f * sin(u * 3.6f + 0.7f + clock * 0.15f)) * broad
      for (wide in 0..WIDE) {
        val v = wide / WIDE.toFloat() * 2f - 1f
        val turn = -0.75f + 3.5f * u + 0.34f * sin(u * 4.2f - clock * 0.26f) + 0.3f * v * sin(u * 3.4f + clock * 0.19f)
        val across = v * half * cos(turn) + 0.035f * sin(v * 2.6f + u * 7f + clock * 0.4f)
        val lengthwise = v * half * 0.32f * sin(turn)
        places[i * 2] = ((x - dy * across + dx * lengthwise) / w * 0.5f + 0.5f) * width
        places[i * 2 + 1] = (0.5f - (y + dx * across + dy * lengthwise) * 0.5f) * height
        along[i * 2] = u
        along[i * 2 + 1] = v
        shades[i] = colour(u, v, turn)
        i++
      }
    }
  }

  private fun pathX(u: Float, w: Float): Float {
    val k = 1f - u
    return (-1.3f * k * k * k - 0.45f * 3f * k * k * u + 0.2f * 3f * k * u * u + 1.35f * u * u * u) * w
  }

  private fun pathY(u: Float): Float {
    val k = 1f - u
    return -0.62f * k * k * k - 1.5f * 3f * k * k * u + 1.35f * 3f * k * u * u + 0.5f * u * u * u + 0.05f * sin(u * 5f + clock * 0.32f)
  }

  /** The fragment shader without its fibres, once per corner of the mesh. */
  private fun shade(u: Float, v: Float, turn: Float, shown: Float, dark: Boolean, tone: Color?): Int {
    fun towards(r: Float, g: Float, b: Float, k: Float) {
      dye[0] += (r - dye[0]) * k
      dye[1] += (g - dye[1]) * k
      dye[2] += (b - dye[2]) * k
    }
    val s = v * 0.5f + 0.5f + 0.13f * sin(u * 5.2f + clock * 0.21f) - 0.06f
    if (tone == null) {
      dye[0] = 0.80f
      dye[1] = 0.94f
      dye[2] = 0.82f
      towards(0.36f, 0.73f, 0.42f, smooth(0.02f, 0.3f, s))
      towards(0.12f, 0.46f, 0.22f, smooth(0.28f, 0.52f, s))
      towards(0.62f, 0.80f, 0.36f, smooth(0.55f, 0.74f, s))
      towards(0.98f, 0.79f, 0.36f, smooth(0.72f, 0.87f, s))
      towards(0.93f, 0.52f, 0.27f, smooth(0.88f, 1.02f, s))
    } else {
      fun wear(depth: Float, k: Float) = towards(tone.red * depth, tone.green * depth, tone.blue * depth, k)
      dye.fill(1f)
      wear(1f, 0.28f + 0.72f * smooth(0.02f, 0.36f, s))
      wear(0.56f, smooth(0.3f, 0.56f, s))
      wear(1f, smooth(0.58f, 0.78f, s))
      towards(1f, 1f, 1f, 0.5f * smooth(0.8f, 1.02f, s))
    }
    towards(0f, 0f, 0f, 0.2f - 0.2f * smooth(-0.35f, 0.45f, abs(cos(turn + v * 0.55f))))
    towards(1f, 1f, 1f, max(0f, cos(turn - 0.55f + v * 0.8f)).pow(18) * 0.34f)
    val ahead = u - head
    towards(1f, 1f, 1f, exp(-ahead * ahead * (if (ahead > 0f) 420f else 26f)) * rush * 0.49f)
    if (dark) {
      dye[0] *= 0.62f
      dye[1] *= 0.74f
      dye[2] *= 0.66f
    }
    val alpha = smooth(-1f, -0.35f, v) * smooth(1f, 0.965f, v) * smooth(shown, shown - 0.22f, u) * (if (dark) 0.82f else 0.96f)
    return Color(dye[0], dye[1], dye[2], alpha).toArgb()
  }
}

private fun smooth(from: Float, to: Float, x: Float): Float {
  val t = ((x - from) / (to - from)).coerceIn(0f, 1f)
  return t * t * (3f - 2f * t)
}

/** The fragment shader of ribbon.ts. `at` arrives as texture coordinates: x along the ribbon, y across it. */
private const val SILK =
  """
uniform float t, shown, dark, own, rush, head;
uniform vec3 tone;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
vec3 brand(float s) {
  vec3 c = mix(vec3(.80,.94,.82), vec3(.36,.73,.42), smoothstep(.02, .3, s));
  c = mix(c, vec3(.12,.46,.22), smoothstep(.28, .52, s));
  c = mix(c, vec3(.62,.80,.36), smoothstep(.55, .74, s));
  c = mix(c, vec3(.98,.79,.36), smoothstep(.72, .87, s));
  return mix(c, vec3(.93,.52,.27), smoothstep(.88, 1.02, s));
}
vec3 single(float s) {
  vec3 c = mix(mix(tone, vec3(1.), .72), tone, smoothstep(.02, .36, s));
  c = mix(c, tone * .56, smoothstep(.3, .56, s));
  c = mix(c, tone, smoothstep(.58, .78, s));
  return mix(c, mix(tone, vec3(1.), .5), smoothstep(.8, 1.02, s));
}
half4 main(vec2 at) {
  float u = at.x, v = at.y;
  float turn = -.75 + 3.5 * u + .34 * sin(u * 4.2 - t * .26) + .3 * v * sin(u * 3.4 + t * .19);
  float s = v * .5 + .5 + .13 * sin(u * 5.2 + t * .21) - .06;
  float fibre = noise(vec2(v * 26. + u * 3., u * 2.2)) * .6 + noise(vec2(v * 95. + u * 6., u * 4.)) * .4;
  float where = s + (fibre - .5) * .10;
  vec3 c = mix(brand(where), single(where), own);
  float light = cos(turn + v * .55);
  c = mix(c * .80, c, smoothstep(-.35, .45, abs(light)));
  c = mix(c, vec3(1.), pow(max(0., cos(turn - .55 + v * .8)), 18.) * .34);
  float ahead = u - head + (fibre - .5) * .05;
  c = mix(c, vec3(1.), exp(-ahead * ahead * (ahead > 0. ? 420. : 26.)) * rush * (.34 + .3 * fibre));
  c += (fibre - .5) * .07;
  c += (hash(at * vec2(2400., 900.)) - .5) * .035;
  c = mix(c, c * vec3(.62,.74,.66), dark);
  float alpha = smoothstep(-1., -.35, v) * (1. - smoothstep(.965, 1., v));
  alpha *= (1. - smoothstep(shown - .22, shown, u)) * mix(.96, .82, dark);
  return half4(half3(clamp(c, 0., 1.) * alpha), half(alpha));
}
"""
