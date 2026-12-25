import SwiftUI

/// Digits that roll from the old figure to the new one, up when it grows and down when it falls. SwiftUI rolls numbers
/// itself; this gives it the AAPM spring. `text` is the finished figure: `value.formatted(.number.locale(Locale(identifier: "id_ID")))`.
struct AapmRollingNumber: View {
  let text: String
  let value: Double

  @Environment(\.accessibilityReduceMotion) private var reduceMotion

  var body: some View {
    Text(text)
      .monospacedDigit()
      .contentTransition(reduceMotion ? .identity : .numericText(value: value))
      .animation(reduceMotion ? nil : .spring(AapmSpring.soft), value: value)
  }
}
