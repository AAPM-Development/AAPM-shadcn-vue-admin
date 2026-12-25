import SwiftUI

/// Everything that can be pressed gives 2% under the finger: `.buttonStyle(AapmPressStyle())`. Under Reduce Motion it dims
/// instead.
struct AapmPressStyle: ButtonStyle {
  func makeBody(configuration: Configuration) -> some View {
    configuration.label.modifier(Press(down: configuration.isPressed))
  }
}

extension View {
  /// Rises into place once, item after item. For a short list that was just opened, not for the rows of a `List`.
  func aapmEnter(_ index: Int = 0, of count: Int = 1) -> some View {
    modifier(Enter(delay: aapmStaggerDelay(index, of: count)))
  }

  /// Refused: the field that is wrong shakes once, label and message with it. Raise `attempts` on every refused submit.
  /// Under Reduce Motion the field blinks instead.
  func aapmShake(_ attempts: Int) -> some View {
    modifier(Shake(attempts: attempts))
  }
}

extension Animation {
  /// The short fade that stands in for travel under Reduce Motion.
  static let aapmCalm = Animation.linear(duration: AapmDuration.reduced)
}

private struct Press: ViewModifier {
  let down: Bool
  @Environment(\.accessibilityReduceMotion) private var reduceMotion

  func body(content: Content) -> some View {
    content
      .scaleEffect(down && !reduceMotion ? Feel.pressScale : 1)
      .opacity(down && reduceMotion ? 0.8 : 1)
      .animation(
        reduceMotion ? .aapmCalm : down ? .timingCurve(AapmEasing.out, duration: AapmDuration.press) : .spring(AapmSpring.snap),
        value: down
      )
  }
}

private struct Enter: ViewModifier {
  let delay: Double
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @State private var shown = false

  func body(content: Content) -> some View {
    content
      .opacity(shown ? 1 : 0)
      .offset(y: shown || reduceMotion ? 0 : Feel.enterRise)
      .onAppear {
        withAnimation(reduceMotion ? .aapmCalm : .timingCurve(AapmEasing.out, duration: AapmDuration.enter).delay(delay)) {
          shown = true
        }
      }
  }
}

private struct Shake: ViewModifier {
  let attempts: Int
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @State private var runs = 0.0

  func body(content: Content) -> some View {
    content
      .modifier(Shaken(runs: runs, calm: reduceMotion))
      .onChange(of: attempts) {
        withAnimation(reduceMotion ? .aapmCalm : .linear(duration: Feel.shake)) { runs += 1 }
      }
  }
}

/// Between two whole numbers of `runs` lies one shake.
private struct Shaken: ViewModifier, Animatable {
  var runs: Double
  let calm: Bool

  nonisolated var animatableData: Double {
    get { runs }
    set { runs = newValue }
  }

  func body(content: Content) -> some View {
    let at = runs.truncatingRemainder(dividingBy: 1)
    content
      .opacity(calm && at > 0 ? 0.4 + 0.6 * at : 1)
      .offset(x: calm ? 0 : swing(at) * Feel.shakeAmplitude)
  }

  private func swing(_ at: Double) -> CGFloat {
    let swings = Feel.shakeSwings
    let place = at * Double(swings.count - 1)
    let step = min(Int(place), swings.count - 2)
    return swings[step] + (swings[step + 1] - swings[step]) * Feel.shakeEasing.value(at: place - Double(step))
  }
}
