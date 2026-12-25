package id.co.aapm.theme

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.keyframes
import androidx.compose.animation.core.tween
import androidx.compose.foundation.interaction.InteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.withContext

/** The short linear fade that stands in for travel when motion is reduced. */
internal suspend fun Animatable<Float, *>.fadeTo(value: Float) =
  withContext(FullSpeed) { animateTo(value, tween(AapmDuration.reduced, easing = LinearEasing)) }

/** Everything that can be pressed gives 2% under the finger. Pass the same [source] to `clickable` or the button. */
@Composable
fun Modifier.aapmPress(source: InteractionSource): Modifier {
  val reduced = LocalReducedMotion.current
  val pressed by source.collectIsPressedAsState()
  val depth = remember { Animatable(0f) }
  LaunchedEffect(pressed, reduced) {
    val to = if (pressed) 1f else 0f
    when {
      reduced -> depth.fadeTo(to)
      pressed -> depth.animateTo(to, tween(AapmDuration.press, easing = AapmEasing.out))
      else -> depth.animateTo(to, AapmSpring.snap())
    }
  }
  return graphicsLayer {
    if (reduced) {
      alpha = 1f - 0.2f * depth.value
    } else {
      scaleX = 1f + (Feel.PRESS_SCALE - 1f) * depth.value
      scaleY = scaleX
    }
  }
}

/** Rises into place once, item after item. For a short list that was just opened, not after a filter or a new page. */
@Composable
fun Modifier.aapmEnter(index: Int = 0, count: Int = 1): Modifier {
  val reduced = LocalReducedMotion.current
  // Saved, so an item that scrolls back into a lazy list does not enter again.
  var entered by rememberSaveable { mutableStateOf(false) }
  val shown = remember { Animatable(if (entered) 1f else 0f) }
  LaunchedEffect(Unit) {
    if (entered) return@LaunchedEffect
    if (reduced) shown.fadeTo(1f)
    else shown.animateTo(1f, tween(AapmDuration.enter, aapmStaggerDelay(index, count), AapmEasing.out))
    entered = true
  }
  return graphicsLayer {
    alpha = shown.value
    if (!reduced) translationY = (1f - shown.value) * Feel.ENTER_RISE.dp.toPx()
  }
}

/**
 * Refused: the field that is wrong shakes once, label and message with it. Raise [attempts] on every refused submit.
 * Under reduced motion the field blinks instead.
 */
@Composable
fun Modifier.aapmShake(attempts: Int): Modifier {
  val reduced = LocalReducedMotion.current
  val first = remember { attempts }
  val x = remember { Animatable(0f) }
  val shown = remember { Animatable(1f) }
  LaunchedEffect(attempts) {
    if (attempts == first) return@LaunchedEffect
    if (reduced) {
      shown.snapTo(0.4f)
      shown.fadeTo(1f)
      return@LaunchedEffect
    }
    x.animateTo(
      0f,
      keyframes {
        durationMillis = Feel.SHAKE_MS
        Feel.shakeSwings.forEachIndexed { i, swing ->
          swing at Feel.SHAKE_MS * i / Feel.shakeSwings.lastIndex using Feel.shakeEasing
        }
      },
    )
  }
  return graphicsLayer {
    translationX = x.value * Feel.SHAKE_AMPLITUDE.dp.toPx()
    alpha = shown.value
  }
}
