# AAPM for SwiftUI

> **Not compiled yet.** This folder was written on Windows, without Xcode. Its numbers are tested against the web's, its syntax was parsed and every call was read against Apple's documentation, but no Swift compiler has seen it. Build it once and look at it before you rely on it.

For iOS 17 and macOS 14 or later, in the Swift 5 language mode. Copy this folder into the app target with `npm exec -- aapm-kit native swiftui <new folder>`. `AapmTokens.swift`, `AapmMotion.swift` and `AapmOutlines.swift` are generated.

```swift
@Environment(\.aapmColors) private var colors

VStack {
  AapmRibbon(busy: sending).frame(height: 280)
  AapmLoader()                                                    // region or page
  Button("Simpan", action: save).buttonStyle(AapmPressStyle())
  AapmLoader(kind: .pure, mark: colors.primaryForeground, accent: colors.primaryForeground)
  AapmMorphIcon(outline: playing ? AapmGlyph.pause : AapmGlyph.play)
  AapmRollingNumber(text: stock.formatted(.number.locale(Locale(identifier: "id_ID"))), value: Double(stock))
  Field().aapmShake(attempts)                                     // attempts += 1 on every refused submit
  ForEach(Array(items.enumerated()), id: \.element.id) { i, item in Item(item).aapmEnter(i, of: items.count) }
}
.aapmTheme()
.aapmSheet(isPresented: $open, label: "Pilihan") { Choices() }

withAnimation(.spring(AapmSpring.settle)) { moved.toggle() }
```

Add Inter and Outfit to the target and to `UIAppFonts`; `.aapmFont(.base, weight: .medium)` uses them and grows with the reader's text size.

- **Reduced motion** follows the system's Reduce Motion while the app runs.
- **Rolling number** is SwiftUI's own `numericText` transition on the AAPM spring, so its digits blur a little as Apple draws them.
- **Ribbon** draws the web's shader with Metal; `AapmRibbon.metal` must be in the same target. Without Metal the ground stays plain.
- **Sheet** is for a short choice. For a whole form use SwiftUI's `.sheet`.
