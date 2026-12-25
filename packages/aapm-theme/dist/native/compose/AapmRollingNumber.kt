package id.co.aapm.theme

import androidx.compose.animation.core.Animatable
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.size
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.key
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.rememberTextMeasurer
import kotlin.math.floor
import kotlin.math.roundToInt

/**
 * Digits that roll from the old figure to the new one, up when it grows and down when it falls. [text] is the finished
 * figure ("Rp 1.250.000"): format it once, with `NumberFormat.getInstance(Locale("id", "ID"))`.
 */
@Composable
fun AapmRollingNumber(
  text: String,
  modifier: Modifier = Modifier,
  style: TextStyle = LocalTextStyle.current,
  color: Color = LocalContentColor.current,
) {
  val figures = style.copy(color = color, fontFeatureSettings = "tnum")
  val before = remember { arrayOf(text) }
  val rises = remember(text) { isGreater(text, before[0]).also { before[0] = text } }
  Row(modifier.clearAndSetSemantics { contentDescription = text }) {
    text.forEachIndexed { i, sign ->
      // Counted from the right: the units stay the units when a figure gains a digit.
      key(text.length - i) {
        if (sign.isDigit()) Digit(sign.digitToInt(), rises, figures) else Text(sign.toString(), style = figures)
      }
    }
  }
}

private fun isGreater(a: String, b: String): Boolean {
  val (x, y) = listOf(a, b).map { it.filter(Char::isDigit).trimStart('0') }
  return if (x.length == y.length) x > y else x.length > y.length
}

@Composable
private fun Digit(value: Int, rises: Boolean, style: TextStyle) {
  val reduced = LocalReducedMotion.current
  val measurer = rememberTextMeasurer(cacheSize = 10)
  val digits = remember(style, measurer) { List(10) { measurer.measure(it.toString(), style) } }
  // Turns like the wheel of a counter: it keeps going past 9 and comes round to 0.
  val wheel = remember { Animatable(value.toFloat()) }
  LaunchedEffect(value) {
    val now = wheel.targetValue.roundToInt()
    val steps = if (rises) (value - now).mod(10) else -(now - value).mod(10)
    if (reduced) wheel.snapTo((now + steps).toFloat()) else wheel.animateTo((now + steps).toFloat(), AapmSpring.soft())
  }
  val width = digits.maxOf { it.size.width }
  val height = digits[0].size.height
  Canvas(with(LocalDensity.current) { Modifier.size(width.toDp(), height.toDp()) }.clipToBounds()) {
    val top = floor(wheel.value)
    for (step in 0..1) {
      val digit = digits[(top.toInt() + step).mod(10)]
      drawText(digit, topLeft = Offset((width - digit.size.width) / 2f, (step - (wheel.value - top)) * height))
    }
  }
}
