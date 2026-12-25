package id.co.aapm.theme

import androidx.compose.animation.core.Easing
import androidx.compose.animation.core.withInfiniteAnimationFrameMillis
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

enum class AapmLoaderKind {
  /** The emblem with a light on its orbit: a region or a page that waits. */
  Orbit,

  /** The emblem alone, for inside a button. Pass the colour of the button's text as [AapmLoader]'s mark and accent. */
  Pure,
}

/** The AAPM mark of every wait. It stands still, but visible, under reduced motion. */
@Composable
fun AapmLoader(
  modifier: Modifier = Modifier,
  kind: AapmLoaderKind = AapmLoaderKind.Orbit,
  size: Dp = if (kind == AapmLoaderKind.Orbit) 48.dp else 20.dp,
  mark: Color = AapmTheme.colors.waitMark,
  accent: Color = AapmTheme.colors.waitAccent,
  track: Color = AapmTheme.colors.waitTrack,
  label: String = "Memuat data",
) {
  val moving = !LocalReducedMotion.current
  var ms by remember { mutableLongStateOf(0L) }
  if (moving) {
    LaunchedEffect(Unit) {
      val start = withInfiniteAnimationFrameMillis { it }
      while (true) withInfiniteAnimationFrameMillis { ms = it - start }
    }
  }
  Canvas(
    modifier.size(size).semantics {
      contentDescription = label
      progressBarRangeInfo = ProgressBarRangeInfo.Indeterminate
    }
  ) {
    // Read here, not above: a frame redraws the canvas and composes nothing.
    val now = if (moving) ms else null
    if (kind == AapmLoaderKind.Orbit) orbit(now, mark, accent, track) else pure(now, mark, accent)
  }
}

private val markPaths = HashMap<String, Path>()

private fun WaitPart.outline() =
  markPaths.getOrPut(path) { PathParser().parsePathString(path).toPath().apply { fillType = PathFillType.EvenOdd } }

/** 0 at rest, 1 at the [peak] of its period, 0 again at the end; each way with the same easing. */
private fun swell(ms: Long, delay: Int, period: Int, peak: Float = 0.5f, easing: Easing = Wait.easing): Float {
  val at = (ms - delay).coerceAtLeast(0) % period / period.toFloat()
  return if (at < peak) easing.transform(at / peak) else 1f - easing.transform((at - peak) / (1f - peak))
}

private fun FloatArray.mix(k: Float) = this[0] + (this[1] - this[0]) * k

/** [ms] is null when nothing may move. */
private fun DrawScope.orbit(ms: Long?, mark: Color, accent: Color, track: Color) =
  with(Wait.Orbit) {
    val centre = Offset(BOX / 2, BOX / 2)
    scale(size.minDimension / BOX, Offset.Zero) {
      drawCircle(track, RADIUS, centre, style = Stroke(TRACK_WIDTH))
      var start = 0f
      var length = STILL
      if (ms != null) {
        val at = ms % ARC_MS / ARC_MS.toFloat() * 2
        val half = at.toInt().coerceAtMost(1)
        val k = arcEasing.transform(at - half)
        start = arcStart[half] + (arcStart[half + 1] - arcStart[half]) * k
        length = arcLength[half] + (arcLength[half + 1] - arcLength[half]) * k
      }
      rotate(if (ms == null) 0f else ms % SPIN_MS / SPIN_MS.toFloat() * SPIN_DEGREES, centre) {
        drawArc(
          Brush.linearGradient(listOf(mark, accent), Offset(LIGHT_FROM, LIGHT_FROM), Offset(LIGHT_TO, LIGHT_TO)),
          startAngle = start * 3.6f,
          sweepAngle = length * 3.6f,
          useCenter = false,
          topLeft = centre - Offset(RADIUS, RADIUS),
          size = Size(RADIUS * 2, RADIUS * 2),
          style = Stroke(ARC_WIDTH, cap = StrokeCap.Round),
        )
      }
      withTransform({
        if (ms != null) scale(1f + (BREATHE_SCALE - 1f) * swell(ms, 0, BREATHE_MS), centre)
        translate(EMBLEM_X, EMBLEM_Y)
        scale(EMBLEM_SCALE, Offset.Zero)
      }) {
        for (part in parts) {
          val alpha = if (ms == null) 1f else part.opacity.mix(swell(ms, part.delay, WAVE_MS))
          drawPath(part.outline(), if (part.accent) accent else mark, alpha)
        }
      }
    }
  }

private fun DrawScope.pure(ms: Long?, mark: Color, accent: Color) =
  with(Wait.Pure) {
    val fit = minOf(size.width / WIDTH, size.height / HEIGHT)
    withTransform({
      translate((size.width - WIDTH * fit) / 2, (size.height - HEIGHT * fit) / 2)
      scale(fit, Offset.Zero)
      translate(-X, -Y)
    }) {
      for (part in parts) {
        val colour = if (part.accent) accent else mark
        if (ms == null) {
          drawPath(part.outline(), colour)
          continue
        }
        val k = swell(ms, part.delay, MS, PEAK)
        withTransform({
          translate(0f, part.y.mix(k))
          scale(part.scale.mix(k), Offset(part.origin[0], part.origin[1]))
        }) {
          drawPath(part.outline(), colour, part.opacity.mix(k))
        }
      }
    }
  }
