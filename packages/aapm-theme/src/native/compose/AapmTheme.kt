package id.co.aapm.theme

import android.content.ContentResolver
import android.database.ContentObserver
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.MotionDurationScale
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight

private val LocalAapmColors = staticCompositionLocalOf<AapmColors> { error("Put the screen inside AapmTheme { }") }
internal val LocalReducedMotion = staticCompositionLocalOf<Boolean> { error("Put the screen inside AapmTheme { }") }

object AapmTheme {
  val colors: AapmColors
    @Composable @ReadOnlyComposable
    get() = LocalAapmColors.current
}

/**
 * The AAPM look for a whole screen, Material 3 components included. Load Inter and Outfit as font resources and pass
 * them as [sans] and [display]; without them the phone's own typeface is used.
 *
 * [reducedMotion] follows the system. Pass `true` for an in-app "no animation" switch.
 */
@Composable
fun AapmTheme(
  dark: Boolean = isSystemInDarkTheme(),
  sans: FontFamily = FontFamily.Default,
  display: FontFamily = sans,
  reducedMotion: Boolean = systemReducedMotion(),
  content: @Composable () -> Unit,
) {
  val colors = if (dark) AapmDarkColors else AapmLightColors
  CompositionLocalProvider(LocalAapmColors provides colors, LocalReducedMotion provides reducedMotion) {
    MaterialTheme(
      colorScheme = remember(dark) { colors.toMaterial(dark) },
      shapes = AapmShapes,
      typography = remember(sans, display) { aapmTypography(sans, display) },
    ) {
      // Outside a Surface, Material's text is black in the dark theme too.
      CompositionLocalProvider(LocalContentColor provides colors.foreground, content = content)
    }
  }
}

/** True while "Remove animations" (or an animator duration scale of 0) is set on the phone. */
@Composable
fun systemReducedMotion(): Boolean {
  val resolver = LocalContext.current.contentResolver
  var off by remember { mutableStateOf(resolver.animationsOff()) }
  DisposableEffect(resolver) {
    val observer =
      object : ContentObserver(Handler(Looper.getMainLooper())) {
        override fun onChange(selfChange: Boolean) {
          off = resolver.animationsOff()
        }
      }
    resolver.registerContentObserver(Settings.Global.getUriFor(Settings.Global.ANIMATOR_DURATION_SCALE), false, observer)
    onDispose { resolver.unregisterContentObserver(observer) }
  }
  return off
}

private fun ContentResolver.animationsOff() = Settings.Global.getFloat(this, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f

/** With animations removed Compose finishes every animation at once. The short fade that replaces travel still runs. */
internal object FullSpeed : MotionDurationScale {
  override val scaleFactor = 1f
}

private val AapmShapes =
  Shapes(
    extraSmall = RoundedCornerShape(AapmRadius.control),
    small = RoundedCornerShape(AapmRadius.control),
    medium = RoundedCornerShape(AapmRadius.card),
    large = RoundedCornerShape(AapmRadius.card),
    extraLarge = RoundedCornerShape(AapmRadius.shell),
  )

private fun aapmTypography(sans: FontFamily, display: FontFamily): Typography {
  fun TextStyle.of(family: FontFamily, weight: FontWeight) = copy(fontFamily = family, fontWeight = weight)
  val base = Typography()
  return Typography(
    displayLarge = base.displayLarge.of(display, AapmType.heading),
    displayMedium = base.displayMedium.of(display, AapmType.heading),
    displaySmall = base.displaySmall.of(display, AapmType.heading),
    headlineLarge = AapmType.pageLg.of(display, AapmType.heading),
    headlineMedium = AapmType.page.of(display, AapmType.heading),
    headlineSmall = AapmType.xl.of(display, AapmType.heading),
    titleLarge = AapmType.lg.of(sans, AapmType.heading),
    titleMedium = AapmType.base.of(sans, AapmType.heading),
    titleSmall = AapmType.sm.of(sans, AapmType.heading),
    bodyLarge = AapmType.base.of(sans, AapmType.body),
    bodyMedium = AapmType.sm.of(sans, AapmType.body),
    bodySmall = AapmType.xs.of(sans, AapmType.body),
    labelLarge = AapmType.sm.of(sans, AapmType.label),
    labelMedium = AapmType.xs.of(sans, AapmType.label),
    labelSmall = AapmType.micro.of(sans, AapmType.label),
  )
}

/** White cards on a grey canvas, green for the one primary action: Material's tinted surfaces are switched off. */
private fun AapmColors.toMaterial(dark: Boolean) =
  (if (dark) darkColorScheme() else lightColorScheme()).copy(
    primary = primary,
    onPrimary = primaryForeground,
    primaryContainer = navActive.compositeOver(card),
    onPrimaryContainer = navActiveForeground,
    secondary = secondaryForeground,
    onSecondary = secondary,
    secondaryContainer = navActive.compositeOver(card),
    onSecondaryContainer = navActiveForeground,
    tertiary = brandAccent,
    onTertiary = brandAccentForeground,
    background = background,
    onBackground = foreground,
    surface = card,
    onSurface = cardForeground,
    surfaceVariant = muted,
    onSurfaceVariant = mutedForeground,
    surfaceTint = Color.Transparent,
    surfaceBright = card,
    surfaceDim = background,
    surfaceContainerLowest = card,
    surfaceContainerLow = card,
    surfaceContainer = popover,
    surfaceContainerHigh = popover,
    surfaceContainerHighest = card,
    inverseSurface = foreground,
    inverseOnSurface = background,
    error = destructive,
    onError = destructiveForeground,
    errorContainer = dangerSoft.compositeOver(card),
    onErrorContainer = danger,
    outline = input,
    outlineVariant = border,
  )
