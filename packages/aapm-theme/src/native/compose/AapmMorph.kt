package id.co.aapm.theme

import android.graphics.PathMeasure
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FiniteAnimationSpec
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.material3.LocalContentColor
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.asAndroidPath
import androidx.compose.ui.graphics.drawscope.Fill
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import kotlin.math.PI
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * An icon that turns into the next one: play to pause, menu to close, copy to check. Changing [outline] half way starts
 * from the shape on screen. Name the control, not the icon: the icon itself says nothing to a screen reader.
 */
@Composable
fun AapmMorphIcon(
  outline: AapmOutline,
  modifier: Modifier = Modifier,
  size: Dp = 24.dp,
  color: Color = LocalContentColor.current,
  spec: FiniteAnimationSpec<Float> = AapmSpring.settle(),
) {
  val reduced = LocalReducedMotion.current
  var shown by remember { mutableStateOf(outline) }
  var morph by remember { mutableStateOf<Morph?>(null) }
  val progress = remember { Animatable(1f) }
  LaunchedEffect(outline) {
    if (outline === shown) return@LaunchedEffect
    val from = morph?.at(progress.value) ?: shown.toPath()
    if (!reduced) {
      progress.snapTo(0f)
      morph = Morph(from, outline.toPath())
      shown = outline
      progress.animateTo(1f, spec)
    }
    morph = null
    shown = outline
  }
  Canvas(modifier.size(size)) {
    scale(this.size.minDimension / 24f, Offset.Zero) {
      drawPath(
        path = morph?.at(progress.value) ?: shown.toPath(),
        color = color,
        style = if (shown.solid) Fill else Stroke(2f, cap = StrokeCap.Round, join = StrokeJoin.Round),
      )
    }
  }
}

private val outlinePaths = HashMap<String, Path>()

private fun AapmOutline.toPath() = outlinePaths.getOrPut(path) { PathParser().parsePathString(path).toPath() }

/**
 * [ring] ends one step before its start, for a closed outline; [line] runs from end to end. [spots] are a few points of
 * whichever fits, to see which outlines are near each other.
 */
private class Contour(val ring: List<Offset>, val line: List<Offset>, val spots: List<Offset>, val closed: Boolean) {
  val centre = spots.centre()
}

private fun List<Offset>.centre() = Offset(sumOf { it.x.toDouble() }.toFloat() / size, sumOf { it.y.toDouble() }.toFloat() / size)

private fun List<Offset>.spread(centre: Offset) = sqrt(sumOf { (it - centre).getDistanceSquared().toDouble() }.toFloat() / size)

private fun Path.contours(count: Int): List<Contour> {
  val measure = PathMeasure(asAndroidPath(), false)
  val at = FloatArray(2)
  fun sample(count: Int, closed: Boolean) =
    List(count) { i ->
      val steps = if (closed) count else count - 1
      measure.getPosTan(measure.length * i / steps, at, null)
      Offset(at[0], at[1])
    }
  return buildList {
    do {
      if (measure.length > 0f) measure.isClosed.let { add(Contour(sample(count, true), sample(count, false), sample(24, it), it)) }
    } while (measure.nextContour())
  }
}

/** The first of those equally near: PathMeasure is too coarse to tell which of two is a hair closer. */
private fun <T> List<T>.nearest(spot: Offset, place: (T) -> Offset) =
  reduce { x, y -> if ((place(y) - spot).getDistance() < (place(x) - spot).getDistance() - 1e-3f) y else x }

/**
 * The web's words/shape.ts: equal points on both outlines, the target's start and direction chosen so each point travels
 * least, and rotation, size and position on their own tracks so a turning shape does not shrink on the way.
 */
internal class Morph(from: Path, to: Path, private val points: Int = 96) {
  private val tracks = pair(from.contours(points), to.contours(points))

  fun at(t: Float): Path = Path().apply { tracks.forEach { it.draw(this, t) } }

  private fun pair(a: List<Contour>, b: List<Contour>): List<Track> {
    if (a.isEmpty() || b.isEmpty()) return emptyList()
    val flip = a.size > b.size
    val few = if (flip) b else a
    val free = (if (flip) a else b).toMutableList()
    fun track(x: Contour, y: Contour) = if (flip) Track(y, x) else Track(x, y)
    val pairs = few.map { x ->
      val near = free.nearest(x.centre) { it.centre }
      free -= near
      track(x, near)
    }
    // An outline without a partner grows out of, or folds into, the nearest point of the others.
    return pairs + free.map { y ->
      val spot = few.flatMap { it.spots }.nearest(y.centre) { it }
      val dot = List(points) { spot }
      track(Contour(dot, dot, dot, y.closed), y)
    }
  }
}

private class Track(a: Contour, b: Contour) {
  private val closed = a.closed && b.closed
  private val start = if (closed) a.ring else a.line
  private val end = if (closed) b.ring else b.line
  private val fromCentre = start.centre()
  private val toCentre = end.centre()
  private val fromSize = start.spread(fromCentre)
  private val toSize = end.spread(toCentre)
  private val angle: Float
  private val from: List<Offset>
  private val to: List<Offset>

  init {
    val target = align(start, end)
    val (dot, cross) = turn(start, target, 0)
    // One side is a dot: nothing to rotate.
    angle = if (fromSize < 1e-3f || toSize < 1e-3f) 0f else atan2(cross, dot)
    from = start.map { (it - fromCentre) / fromSize.orOne() }
    to = target.map { ((it - toCentre) / toSize.orOne()).rotated(-angle) }
  }

  fun draw(path: Path, t: Float) {
    val size = fromSize + (toSize - fromSize) * t
    val centre = fromCentre + (toCentre - fromCentre) * t
    for (i in from.indices) {
      val at = centre + ((from[i] + (to[i] - from[i]) * t) * size).rotated(angle * t)
      if (i == 0) path.moveTo(at.x, at.y) else path.lineTo(at.x, at.y)
    }
    if (closed) path.close()
  }

  private fun turn(a: List<Offset>, b: List<Offset>, shift: Int): Pair<Float, Float> {
    var dot = 0f
    var cross = 0f
    for (i in a.indices) {
      val p = a[i] - fromCentre
      val q = b[(i + shift) % b.size] - toCentre
      dot += p.x * q.x + p.y * q.y
      cross += p.x * q.y - p.y * q.x
    }
    return dot to cross
  }

  /** A turn costs a little, so a circle does not spin into a square, while a bar that stands up really rotates. */
  private fun align(a: List<Offset>, b: List<Offset>): List<Offset> {
    val area = fromSize.orOne() * toSize.orOne() * a.size
    fun cost(list: List<Offset>, shift: Int): Float {
      val (dot, cross) = turn(a, list, shift)
      val turned = atan2(cross, dot) / PI.toFloat()
      return 2f - 2f * hypot(dot, cross) / area + 0.15f * turned * turned
    }
    var best = b
    var bestShift = 0
    var least = cost(b, 0)
    for (list in listOf(b, b.reversed())) {
      for (shift in 0 until if (closed) b.size else 1) {
        val c = cost(list, shift)
        if (c < least - 1e-6f) {
          best = list
          bestShift = shift
          least = c
        }
      }
    }
    return List(b.size) { best[(it + bestShift) % b.size] }
  }
}

/** Rounding leaves a dot a tiny size; dividing by that would throw it off its place. */
private fun Float.orOne() = if (this < 1e-3f) 1f else this

private fun Offset.rotated(angle: Float) = Offset(x * cos(angle) - y * sin(angle), x * sin(angle) + y * cos(angle))
