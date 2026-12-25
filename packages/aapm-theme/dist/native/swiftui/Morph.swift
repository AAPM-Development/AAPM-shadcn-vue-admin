import SwiftUI

extension Path {
  /// Reads the path data of the generated outlines: absolute M, L, C and Z, one space between all parts.
  init(aapm data: String) {
    self.init()
    readOutline(data) { command, points in
      switch command {
      case "M": move(to: points[0])
      case "L": addLine(to: points[0])
      case "C": addCurve(to: points[2], control1: points[0], control2: points[1])
      default: closeSubpath()
      }
    }
  }
}

private func readOutline(_ data: String, _ each: (Substring, [CGPoint]) -> Void) {
  var parts = data.split(separator: " ").makeIterator()
  let count: [Substring: Int] = ["M": 1, "L": 1, "C": 3]
  while let command = parts.next() {
    let points = (0..<count[command, default: 0]).map { _ in
      CGPoint(x: Double(parts.next()!)!, y: Double(parts.next()!)!)
    }
    each(command, points)
  }
}

/// One outline as a line of points.
struct Contour {
  var points: [CGPoint]
  var closed = false

  static func all(in data: String) -> [Contour] {
    var all: [Contour] = []
    readOutline(data) { command, points in
      switch command {
      case "M": all.append(Contour(points: points))
      case "L": all[all.count - 1].points.append(points[0])
      case "C":
        let from = all[all.count - 1].points.last!
        for i in 1...24 {
          let t = CGFloat(i) / 24
          let u = 1 - t
          let early: CGPoint = from * (u * u * u) + points[0] * (3 * u * u * t)
          let late: CGPoint = points[1] * (3 * u * t * t) + points[2] * (t * t * t)
          all[all.count - 1].points.append(early + late)
        }
      default:
        all[all.count - 1].points.append(all[all.count - 1].points[0])
        all[all.count - 1].closed = true
      }
    }
    return all
  }

  /// `count` points at equal distances. A closed outline ends one step before its start.
  func sampled(_ count: Int, closed: Bool) -> [CGPoint] {
    var lengths: [CGFloat] = [0]
    for (a, b) in zip(points, points.dropFirst()) {
      lengths.append(lengths.last! + (b - a).length)
    }
    var at = 1
    return (0..<count).map { i in
      let target = lengths.last! * CGFloat(i) / CGFloat(closed ? count : count - 1)
      while at < points.count - 1, lengths[at] < target { at += 1 }
      let span = lengths[at] - lengths[at - 1]
      return points[at - 1] + (points[at] - points[at - 1]) * (span == 0 ? 0 : (target - lengths[at - 1]) / span)
    }
  }
}

/// The web's words/shape.ts: equal points on both outlines, the target's start and direction chosen so each point travels
/// least, and rotation, size and position on their own tracks so a turning shape does not shrink on the way.
struct Morph {
  private var tracks: [Track] = []

  init(from a: [Contour], to b: [Contour], points: Int = 96) {
    guard !a.isEmpty, !b.isEmpty else { return }
    let flip = a.count > b.count
    let few = flip ? b : a
    var free = flip ? a : b
    func track(_ x: Contour, _ y: Contour) -> Track {
      flip ? Track(from: y, to: x, points: points) : Track(from: x, to: y, points: points)
    }
    func spots(_ x: Contour) -> [CGPoint] { x.sampled(24, closed: x.closed) }
    for x in few {
      let spot = spots(x).centre
      let near = free.indices.min { (spots(free[$0]).centre - spot).length < (spots(free[$1]).centre - spot).length }!
      tracks.append(track(x, free.remove(at: near)))
    }
    // An outline without a partner grows out of, or folds into, the nearest point of the others.
    for y in free {
      let centre = spots(y).centre
      let spot = few.flatMap(spots).min { ($0 - centre).length < ($1 - centre).length }!
      tracks.append(track(Contour(points: [spot, spot], closed: y.closed), y))
    }
  }

  func contours(at t: Double) -> [Contour] {
    tracks.map { track in
      let points = track.points(at: t)
      return Contour(points: track.closed ? points + [points[0]] : points, closed: track.closed)
    }
  }

  func path(at t: Double) -> Path {
    Path { path in
      for contour in contours(at: t) {
        path.addLines(contour.points)
        if contour.closed { path.closeSubpath() }
      }
    }
  }
}

private struct Track {
  let closed: Bool
  let angle: CGFloat
  let fromCentre, toCentre: CGPoint
  let fromSize, toSize: CGFloat
  let from, to: [CGPoint]

  init(from a: Contour, to b: Contour, points: Int) {
    closed = a.closed && b.closed
    let start = a.sampled(points, closed: closed)
    let end = b.sampled(points, closed: closed)
    let (startCentre, endCentre) = (start.centre, end.centre)
    let (startSize, endSize) = (start.spread, end.spread)
    let centred = start.map { $0 - startCentre }
    let target = align(centred, end.map { $0 - endCentre }, closed: closed, area: startSize.orOne * endSize.orOne)
    let (dot, cross) = turn(centred, target)
    // One side is a dot: nothing to rotate.
    let angle = startSize < 1e-3 || endSize < 1e-3 ? 0 : atan2(cross, dot)
    from = centred.map { $0 * (1 / startSize.orOne) }
    to = target.map { ($0 * (1 / endSize.orOne)).turned(-angle) }
    self.angle = angle
    fromCentre = startCentre
    toCentre = endCentre
    fromSize = startSize
    toSize = endSize
  }

  func points(at progress: Double) -> [CGPoint] {
    let t = CGFloat(progress)
    let size = fromSize + (toSize - fromSize) * t
    let centre = fromCentre + (toCentre - fromCentre) * t
    return zip(from, to).map { p, q in centre + ((p + (q - p) * t) * size).turned(angle * t) }
  }
}

private func turn(_ a: [CGPoint], _ b: [CGPoint], _ shift: Int = 0) -> (dot: CGFloat, cross: CGFloat) {
  var (dot, cross): (CGFloat, CGFloat) = (0, 0)
  for (i, p) in a.enumerated() {
    let q = b[(i + shift) % b.count]
    dot += p.x * q.x + p.y * q.y
    cross += p.x * q.y - p.y * q.x
  }
  return (dot, cross)
}

/// A turn costs a little, so a circle does not spin into a square, while a bar that stands up really rotates.
private func align(_ a: [CGPoint], _ b: [CGPoint], closed: Bool, area: CGFloat) -> [CGPoint] {
  var best = (list: b, shift: 0, cost: CGFloat.infinity)
  for list in [b, Array(b.reversed())] {
    for shift in 0..<(closed ? b.count : 1) {
      let (dot, cross) = turn(a, list, shift)
      let turned = atan2(cross, dot) / .pi
      let cost: CGFloat = 2 - 2 * hypot(dot, cross) / (area * CGFloat(a.count)) + 0.15 * turned * turned
      if cost < best.cost - 1e-9 { best = (list, shift, cost) }
    }
  }
  return b.indices.map { best.list[($0 + best.shift) % b.count] }
}

extension [CGPoint] {
  fileprivate var centre: CGPoint { reduce(.zero, +) * (1 / CGFloat(count)) }

  fileprivate var spread: CGFloat {
    let middle = centre
    return (reduce(CGFloat(0)) { $0 + ($1 - middle).length * ($1 - middle).length } / CGFloat(count)).squareRoot()
  }
}

extension CGFloat {
  /// Rounding leaves a dot a tiny size; dividing by that would throw it off its place.
  fileprivate var orOne: CGFloat { self < 1e-3 ? 1 : self }
}

extension CGPoint {
  fileprivate static func + (a: CGPoint, b: CGPoint) -> CGPoint { CGPoint(x: a.x + b.x, y: a.y + b.y) }
  fileprivate static func - (a: CGPoint, b: CGPoint) -> CGPoint { CGPoint(x: a.x - b.x, y: a.y - b.y) }
  fileprivate static func * (a: CGPoint, k: CGFloat) -> CGPoint { CGPoint(x: a.x * k, y: a.y * k) }
  fileprivate var length: CGFloat { hypot(x, y) }

  fileprivate func turned(_ angle: CGFloat) -> CGPoint {
    CGPoint(x: x * cos(angle) - y * sin(angle), y: x * sin(angle) + y * cos(angle))
  }
}
