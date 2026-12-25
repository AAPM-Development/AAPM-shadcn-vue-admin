import SwiftUI

/// The AAPM mark of every wait. It stands still, but visible, under Reduce Motion.
struct AapmLoader: View {
  enum Kind {
    /// The emblem with a light on its orbit: a region or a page that waits.
    case orbit
    /// The emblem alone, for inside a button. Pass the colour of the button's text as `mark` and `accent`.
    case pure
  }

  var kind = Kind.orbit
  /// 48 for the orbit and 20 for the pure mark, unless given.
  var size: CGFloat?
  var mark: Color?
  var accent: Color?
  var track: Color?
  var label: LocalizedStringKey = "Memuat data"

  @Environment(\.aapmColors) private var colors
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @State private var start = Date.now

  var body: some View {
    let mark = self.mark ?? colors.waitMark
    let accent = self.accent ?? colors.waitAccent
    let track = self.track ?? colors.waitTrack
    let side = size ?? (kind == .orbit ? 48 : 20)
    TimelineView(.animation(paused: reduceMotion)) { timeline in
      let time = reduceMotion ? nil : timeline.date.timeIntervalSince(start)
      Canvas { context, size in
        switch kind {
        case .orbit: orbit(context, size, time, mark, accent, track)
        case .pure: pure(context, size, time, mark, accent)
        }
      }
    }
    .frame(width: side, height: side)
    .accessibilityElement()
    .accessibilityLabel(label)
    .accessibilityAddTraits(.updatesFrequently)
  }
}

/// 0 at rest, 1 at the peak of the period, 0 again at the end; each way with the same easing.
private func swell(_ time: Double, _ delay: Double, _ period: Double, peak: Double = 0.5) -> Double {
  let at = max(0, time - delay).truncatingRemainder(dividingBy: period) / period
  return at < peak ? waitEasing.value(at: at / peak) : 1 - waitEasing.value(at: (at - peak) / (1 - peak))
}

private func mix(_ range: (Double, Double), _ k: Double) -> Double {
  range.0 + (range.1 - range.0) * k
}

/// `time` is nil when nothing may move.
private func orbit(_ context: GraphicsContext, _ size: CGSize, _ time: Double?, _ mark: Color, _ accent: Color, _ track: Color) {
  let middle = CGPoint(x: WaitOrbit.box / 2, y: WaitOrbit.box / 2)
  let ring = CGRect(x: middle.x - WaitOrbit.radius, y: middle.y - WaitOrbit.radius, width: WaitOrbit.radius * 2, height: WaitOrbit.radius * 2)
  var context = context
  let fit = min(size.width, size.height) / WaitOrbit.box
  context.scaleBy(x: fit, y: fit)
  context.stroke(Path(ellipseIn: ring), with: .color(track), lineWidth: WaitOrbit.trackWidth)

  var start = 0.0
  var length = WaitOrbit.still
  if let time {
    let at = time.truncatingRemainder(dividingBy: WaitOrbit.arc) / WaitOrbit.arc * 2
    let half = at < 1 ? 0 : 1
    let k = WaitOrbit.arcEasing.value(at: at - Double(half))
    start = mix((WaitOrbit.arcStart[half], WaitOrbit.arcStart[half + 1]), k)
    length = mix((WaitOrbit.arcLength[half], WaitOrbit.arcLength[half + 1]), k)
  }
  var light = context
  if let time {
    light.translateBy(x: middle.x, y: middle.y)
    light.rotate(by: .degrees(time.truncatingRemainder(dividingBy: WaitOrbit.spin) / WaitOrbit.spin * WaitOrbit.spinDegrees))
    light.translateBy(x: -middle.x, y: -middle.y)
  }
  let arc = Path {
    // With y pointing down, `clockwise: false` is the way a clock turns.
    $0.addArc(center: middle, radius: WaitOrbit.radius, startAngle: .degrees(start * 3.6), endAngle: .degrees((start + length) * 3.6), clockwise: false)
  }
  light.stroke(
    arc,
    with: .linearGradient(Gradient(colors: [mark, accent]), startPoint: WaitOrbit.light.from, endPoint: WaitOrbit.light.to),
    style: StrokeStyle(lineWidth: WaitOrbit.arcWidth, lineCap: .round)
  )

  context.translateBy(x: middle.x, y: middle.y)
  if let time {
    let breath = mix((1, WaitOrbit.breatheScale), swell(time, 0, WaitOrbit.breathe))
    context.scaleBy(x: breath, y: breath)
  }
  context.translateBy(x: WaitOrbit.emblem.x - middle.x, y: WaitOrbit.emblem.y - middle.y)
  context.scaleBy(x: WaitOrbit.emblemScale, y: WaitOrbit.emblemScale)
  for part in WaitOrbit.parts {
    context.opacity = time.map { mix(part.opacity, swell($0, part.delay, WaitOrbit.wave)) } ?? 1
    context.fill(part.path, with: .color(part.accent ? accent : mark), style: FillStyle(eoFill: true))
  }
}

private func pure(_ context: GraphicsContext, _ size: CGSize, _ time: Double?, _ mark: Color, _ accent: Color) {
  let box = WaitPure.box
  let fit = min(size.width / box.width, size.height / box.height)
  var context = context
  context.translateBy(x: (size.width - box.width * fit) / 2, y: (size.height - box.height * fit) / 2)
  context.scaleBy(x: fit, y: fit)
  context.translateBy(x: -box.minX, y: -box.minY)
  for part in WaitPure.parts {
    var layer = context
    if let time {
      let k = swell(time, part.delay, WaitPure.duration, peak: WaitPure.peak)
      let scale = mix(part.scale, k)
      layer.translateBy(x: part.origin.x, y: part.origin.y + mix(part.y, k))
      layer.scaleBy(x: scale, y: scale)
      layer.translateBy(x: -part.origin.x, y: -part.origin.y)
      layer.opacity = mix(part.opacity, k)
    }
    layer.fill(part.path, with: .color(part.accent ? accent : mark), style: FillStyle(eoFill: true))
  }
}
