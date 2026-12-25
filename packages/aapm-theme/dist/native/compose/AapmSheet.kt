package id.co.aapm.theme

import androidx.compose.animation.core.Animatable
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.draggable
import androidx.compose.foundation.gestures.rememberDraggableState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LocalContentColor
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.dismiss
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.DialogWindowProvider
import kotlin.math.abs
import kotlin.math.sign
import kotlinx.coroutines.launch

/** Resistance past an edge: the further you pull, the less it gives. */
fun aapmRubberband(over: Float, size: Float): Float =
  if (size == 0f) 0f else sign(over) * (1f - 1f / (abs(over) * Feel.PULL_GIVE / size + 1f)) * size

/**
 * Choices near the thumb. The sheet follows the finger 1:1, resists being pulled above its place, and on release takes
 * over the speed of the finger. Back, the area behind it and a pull all call [onClose]; the sheet leaves when [open] does.
 * A part that scrolls keeps its own drag; pull the handle or a part that does not.
 */
@Composable
fun AapmSheet(open: Boolean, onClose: () -> Unit, label: String, modifier: Modifier = Modifier, content: @Composable ColumnScope.() -> Unit) {
  var mounted by remember { mutableStateOf(open) }
  if (open) mounted = true
  if (!mounted) return

  val reduced = LocalReducedMotion.current
  val colors = AapmTheme.colors
  val scope = rememberCoroutineScope()
  // In heights of the sheet: 0 in place, 1 below the edge. Known before the sheet is measured.
  val away = remember { Animatable(1f) }
  var height by remember { mutableFloatStateOf(1f) }
  var pull by remember { mutableFloatStateOf(0f) }
  var speed by remember { mutableFloatStateOf(0f) }
  var releases by remember { mutableIntStateOf(0) }

  LaunchedEffect(open, releases) {
    val to = if (open) 0f else 1f
    if (reduced) away.fadeTo(to) else away.animateTo(to, AapmSpring.sheet(0.0005f), speed)
    speed = 0f
    mounted = open
  }

  Dialog(onClose, DialogProperties(usePlatformDefaultWidth = false, decorFitsSystemWindows = false)) {
    val window = (LocalView.current.parent as DialogWindowProvider).window
    SideEffect {
      window.setDimAmount(0f)
      window.setWindowAnimations(0)
    }
    Box(Modifier.fillMaxSize()) {
      Box(
        Modifier.fillMaxSize()
          .graphicsLayer { alpha = (1f - away.value).coerceIn(0f, 1f) }
          .background(Color.Black.copy(alpha = 0.4f))
          .pointerInput(onClose) { detectTapGestures { onClose() } }
      )
      Column(
        modifier
          .align(Alignment.BottomCenter)
          .widthIn(max = 640.dp)
          .fillMaxWidth()
          .onSizeChanged { height = it.height.toFloat() }
          .graphicsLayer { if (reduced) alpha = 1f - away.value else translationY = away.value * size.height }
          .draggable(
            rememberDraggableState { delta ->
              pull += delta
              val shown = if (pull < 0f) aapmRubberband(pull, height) else pull
              scope.launch { away.snapTo(shown / height) }
            },
            Orientation.Vertical,
            enabled = !reduced,
            onDragStarted = { pull = away.value * height },
            onDragStopped = { velocity ->
              speed = (velocity / height).coerceIn(-40f, 40f)
              if (pull + velocity * Feel.PULL_COAST > height / 3f) onClose()
              releases++
            },
          )
          // The surface goes on below the edge, so an overshoot or a pull upwards never shows a gap.
          .drawBehind { drawRect(colors.popover, Offset(0f, size.height), size) }
          .background(colors.popover, RoundedCornerShape(topStart = AapmRadius.shell, topEnd = AapmRadius.shell))
          .semantics {
            paneTitle = label
            dismiss {
              onClose()
              true
            }
          }
          .navigationBarsPadding()
          .imePadding()
      ) {
        Box(
          Modifier.align(Alignment.CenterHorizontally)
            .padding(vertical = AapmSpace * 3)
            .size(AapmSpace * 9, AapmSpace)
            .background(colors.border, CircleShape)
        )
        CompositionLocalProvider(LocalContentColor provides colors.popoverForeground) { content() }
      }
    }
  }
}
