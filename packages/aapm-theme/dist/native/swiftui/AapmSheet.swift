import SwiftUI

/// Resistance past an edge: the further you pull, the less it gives.
func aapmRubberband(_ over: CGFloat, _ size: CGFloat) -> CGFloat {
  guard size > 0 else { return 0 }
  return (over < 0 ? -1 : 1) * (1 - 1 / (abs(over) * Feel.pullGive / size + 1)) * size
}

extension View {
  /// Choices near the thumb. Put it on the outermost view of the screen. The sheet follows the finger 1:1, resists being
  /// pulled above its place, and on release takes over the speed of the finger. The area behind it and a pull close it.
  ///
  /// For a whole form use SwiftUI's own `.sheet`: it has detents and moves with the keyboard, on Apple's spring.
  func aapmSheet<Content: View>(
    isPresented: Binding<Bool>, label: LocalizedStringKey, @ViewBuilder content: @escaping () -> Content
  ) -> some View {
    overlay { Sheet(isPresented: isPresented, label: label, content: content) }
  }
}

private struct Sheet<Content: View>: View {
  @Binding var isPresented: Bool
  let label: LocalizedStringKey
  @ViewBuilder let content: () -> Content

  @Environment(\.aapmColors) private var colors
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @State private var height: CGFloat = 1
  @State private var pull: CGFloat = 0
  /// Heights per second at the moment the finger let go.
  @State private var speed = 0.0

  var body: some View {
    GeometryReader { screen in
      ZStack(alignment: .bottom) {
        Color.clear
        if isPresented {
          Color.black
            .opacity(0.4 * Double(1 - max(0, pull) / height))
            .onTapGesture(perform: close)
            .accessibilityHidden(true)
            .transition(.opacity)
          panel(bottom: screen.safeAreaInsets.bottom)
            .transition(reduceMotion ? .opacity : .move(edge: .bottom))
        }
      }
      .ignoresSafeArea()
      .animation(reduceMotion ? .aapmCalm : .interpolatingSpring(AapmSpring.sheet, initialVelocity: speed), value: isPresented)
    }
    .allowsHitTesting(isPresented)
  }

  private func panel(bottom: CGFloat) -> some View {
    VStack(spacing: 0) {
      Capsule()
        .fill(colors.border)
        .frame(width: aapmSpace * 9, height: aapmSpace)
        .padding(.vertical, aapmSpace * 3)
      content()
    }
    .padding(.bottom, bottom)
    .frame(maxWidth: 640)
    .foregroundStyle(colors.popoverForeground)
    .background {
      // The surface goes on below the edge, so an overshoot or a pull upwards never shows a gap.
      UnevenRoundedRectangle(topLeadingRadius: AapmRadius.shell, topTrailingRadius: AapmRadius.shell)
        .fill(colors.popover)
        .padding(.bottom, -500)
    }
    .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { height = max(1, $0) }
    .offset(y: place)
    .gesture(drag, including: reduceMotion ? .subviews : .all)
    .accessibilityElement(children: .contain)
    .accessibilityLabel(label)
    .accessibilityAddTraits(.isModal)
    .accessibilityAction(.escape, close)
    .onDisappear {
      pull = 0
      speed = 0
    }
  }

  /// Where the finger holds the sheet, in points below its place.
  private var place: CGFloat { pull < 0 ? aapmRubberband(pull, height) : pull }

  private var drag: some Gesture {
    // Measured on the screen: the sheet itself moves under the finger.
    DragGesture(coordinateSpace: .global)
      .onChanged { pull = $0.translation.height }
      .onEnded { drag in
        let velocity = drag.velocity.height
        if pull + velocity * Feel.pullCoast > height / 3 {
          speed = max(-40, min(40, velocity / height))
          isPresented = false
        } else {
          // SwiftUI counts speed in trips from here to the target per second.
          let trip = -place
          let start = trip == 0 ? 0 : max(-40, min(40, velocity / trip))
          withAnimation(.interpolatingSpring(AapmSpring.sheet, initialVelocity: start)) { pull = 0 }
        }
      }
  }

  private func close() {
    speed = 0
    isPresented = false
  }
}
