import 'package:flutter/material.dart';

import 'tokens.dart';

/// The AAPM look for `MaterialApp(theme: aapmTheme(Brightness.light), darkTheme: aapmTheme(Brightness.dark))`.
///
/// Add Inter and Outfit to the app's own fonts; without them the platform's typeface is used.
ThemeData aapmTheme(Brightness brightness, {String sans = 'Inter', String display = 'Outfit'}) {
  final dark = brightness == Brightness.dark;
  final c = dark ? AapmColors.dark : AapmColors.light;
  final control = RoundedRectangleBorder(borderRadius: BorderRadius.circular(AapmRadius.control));
  final button = ButtonStyle(shape: WidgetStatePropertyAll(control));
  OutlineInputBorder field(Color color) =>
      OutlineInputBorder(borderRadius: BorderRadius.circular(AapmRadius.control), borderSide: BorderSide(color: color));
  TextStyle text(TextStyle style, [FontWeight weight = FontWeight.w400]) => style.copyWith(fontWeight: weight);
  TextStyle title(TextStyle style) => style.copyWith(fontFamily: display, fontWeight: FontWeight.w600);

  return ThemeData(
    brightness: brightness,
    fontFamily: sans,
    scaffoldBackgroundColor: c.background,
    dividerColor: c.border,
    extensions: [c],
    // White cards on a grey canvas, green for the one primary action: Material's tinted surfaces are switched off.
    colorScheme: (dark ? const ColorScheme.dark() : const ColorScheme.light()).copyWith(
      primary: c.primary,
      onPrimary: c.primaryForeground,
      primaryContainer: Color.alphaBlend(c.navActive, c.card),
      onPrimaryContainer: c.navActiveForeground,
      secondary: c.secondaryForeground,
      onSecondary: c.secondary,
      secondaryContainer: Color.alphaBlend(c.navActive, c.card),
      onSecondaryContainer: c.navActiveForeground,
      tertiary: c.brandAccent,
      onTertiary: c.brandAccentForeground,
      error: c.destructive,
      onError: c.destructiveForeground,
      errorContainer: Color.alphaBlend(c.dangerSoft, c.card),
      onErrorContainer: c.danger,
      surface: c.card,
      onSurface: c.cardForeground,
      onSurfaceVariant: c.mutedForeground,
      surfaceDim: c.background,
      surfaceBright: c.card,
      surfaceContainerLowest: c.card,
      surfaceContainerLow: c.card,
      surfaceContainer: c.popover,
      surfaceContainerHigh: c.popover,
      surfaceContainerHighest: c.muted,
      surfaceTint: Colors.transparent,
      inverseSurface: c.foreground,
      onInverseSurface: c.background,
      outline: c.input,
      outlineVariant: c.border,
    ),
    textTheme: TextTheme(
      headlineLarge: title(AapmType.pageLg),
      headlineMedium: title(AapmType.page),
      headlineSmall: title(AapmType.xl),
      titleLarge: text(AapmType.lg, FontWeight.w600),
      titleMedium: text(AapmType.base, FontWeight.w600),
      titleSmall: text(AapmType.sm, FontWeight.w600),
      bodyLarge: text(AapmType.base),
      bodyMedium: text(AapmType.sm),
      bodySmall: text(AapmType.xs),
      labelLarge: text(AapmType.sm, FontWeight.w500),
      labelMedium: text(AapmType.xs, FontWeight.w500),
      labelSmall: text(AapmType.micro, FontWeight.w500),
    ).apply(bodyColor: c.foreground, displayColor: c.foreground),
    filledButtonTheme: FilledButtonThemeData(style: button),
    outlinedButtonTheme: OutlinedButtonThemeData(style: button),
    textButtonTheme: TextButtonThemeData(style: button),
    cardTheme: CardThemeData(
      elevation: 0,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AapmRadius.card), side: BorderSide(color: c.border)),
    ),
    dialogTheme: DialogThemeData(shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AapmRadius.shell))),
    inputDecorationTheme: InputDecorationTheme(
      border: field(c.input),
      enabledBorder: field(c.input),
      focusedBorder: field(c.ring),
      errorBorder: field(c.danger),
      focusedErrorBorder: field(c.danger),
    ),
  );
}

/// True while the phone asks for less motion: "Remove animations" on Android, "Reduce Motion" on iOS. A switch inside the
/// app wins with `MediaQuery(data: MediaQuery.of(context).copyWith(disableAnimations: true), child: …)`.
///
/// Android's setting is followed at once. Flutter only tells iOS apps in 3.50 and later, so this reads it when a widget is
/// built.
bool aapmReducedMotion(BuildContext context) =>
    MediaQuery.disableAnimationsOf(context) || View.of(context).platformDispatcher.accessibilityFeatures.reduceMotion;
