import SwiftUI

extension EnvironmentValues {
  /// The colours of the light or dark mode around the view: `@Environment(\.aapmColors) private var colors`.
  var aapmColors: AapmColors { colorScheme == .dark ? .dark : .light }
}

extension View {
  /// Inter for text, Outfit for display figures, growing with the reader's text size. Add both fonts to the app and to
  /// `UIAppFonts`; without them the system typeface is used.
  func aapmFont(_ type: AapmType, weight: Font.Weight = .regular, display: Bool = false) -> some View {
    // Both faces take about 1.21 times their size per line; the rest of the web's line height goes between the lines.
    font(.custom(display ? "Outfit" : "Inter", size: type.size).weight(weight))
      .lineSpacing(max(0, type.line - type.size * 1.21))
  }

  /// The AAPM canvas, text colour and accent for a whole screen.
  func aapmTheme() -> some View {
    modifier(ThemeModifier())
  }
}

private struct ThemeModifier: ViewModifier {
  @Environment(\.aapmColors) private var colors

  func body(content: Content) -> some View {
    content
      .aapmFont(.base)
      .foregroundStyle(colors.foreground)
      .tint(colors.primary)
      .background(colors.background, ignoresSafeAreaEdges: .all)
  }
}
