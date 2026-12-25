import SwiftUI

/// An icon that turns into the next one: play to pause, menu to close, copy to check. Changing `outline` half way starts
/// from the shape on screen. It takes the foreground style around it. Name the control it sits in, not the icon.
struct AapmMorphIcon: View {
  let outline: AapmOutline
  var size: CGFloat = 24
  var spring = AapmSpring.settle

  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @State private var morph: Morph?
  @State private var began = Date.distantPast

  var body: some View {
    // The spring is a function of time, so an interrupted morph knows exactly where it was.
    TimelineView(.animation(paused: morph == nil)) { timeline in
      Canvas { context, size in
        let fit = min(size.width, size.height) / 24
        context.scaleBy(x: fit, y: fit)
        let shape = morph?.path(at: progress(timeline.date)) ?? Path(aapm: outline.path)
        if outline.solid {
          context.fill(shape, with: .foreground)
        } else {
          context.stroke(shape, with: .foreground, style: StrokeStyle(lineWidth: 2, lineCap: .round, lineJoin: .round))
        }
      }
    }
    .frame(width: size, height: size)
    .accessibilityHidden(true)
    .onChange(of: outline) { before, now in
      let shown = morph?.contours(at: progress(.now)) ?? Contour.all(in: before.path)
      morph = reduceMotion ? nil : Morph(from: shown, to: Contour.all(in: now.path))
      began = .now
    }
    .task(id: began) {
      guard morph != nil else { return }
      try? await Task.sleep(for: .seconds(spring.settlingDuration))
      if !Task.isCancelled { morph = nil }
    }
  }

  private func progress(_ now: Date) -> Double {
    spring.value(target: 1.0, time: max(0, now.timeIntervalSince(began)))
  }
}
