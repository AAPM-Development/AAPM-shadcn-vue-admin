import 'dart:math';
import 'dart:ui';

/// Reads the path data of the generated outlines: absolute M, L, C and Z, one space between all parts.
Path parseOutline(String data) {
  final path = Path();
  final parts = data.split(' ').iterator;
  double next() => double.parse((parts..moveNext()).current);
  while (parts.moveNext()) {
    switch (parts.current) {
      case 'M':
        path.moveTo(next(), next());
      case 'L':
        path.lineTo(next(), next());
      case 'C':
        path.cubicTo(next(), next(), next(), next(), next(), next());
      case 'Z':
        path.close();
    }
  }
  return path;
}

Offset _centre(List<Offset> points) => points.reduce((a, b) => a + b) / points.length.toDouble();

double _spread(List<Offset> points, Offset centre) =>
    sqrt(points.fold(0.0, (sum, p) => sum + (p - centre).distanceSquared) / points.length);

Offset _turned(Offset p, double angle) =>
    Offset(p.dx * cos(angle) - p.dy * sin(angle), p.dx * sin(angle) + p.dy * cos(angle));

/// Rounding leaves a dot a tiny size; dividing by that would throw it off its place.
double _orOne(double size) => size < 1e-3 ? 1 : size;

/// The first of those equally near: path metrics are too coarse to tell which of two is a hair closer.
T _nearest<T>(Iterable<T> all, Offset spot, Offset Function(T) place) =>
    all.reduce((x, y) => (place(y) - spot).distance < (place(x) - spot).distance - 1e-3 ? y : x);

/// [ring] ends one step before its start, for a closed outline; [line] runs from end to end. [spots] are a few points of
/// whichever fits, to see which outlines are near each other.
class _Contour {
  _Contour(this.ring, this.line, this.spots, this.closed);

  factory _Contour.of(PathMetric metric, int count) {
    List<Offset> sample(int count, bool closed) => [
      for (var i = 0; i < count; i++) metric.getTangentForOffset(metric.length * i / (closed ? count : count - 1))!.position,
    ];
    return _Contour(sample(count, true), sample(count, false), sample(24, metric.isClosed), metric.isClosed);
  }

  final List<Offset> ring, line, spots;
  final bool closed;
  late final Offset centre = _centre(spots);
}

/// The web's words/shape.ts: equal points on both outlines, the target's start and direction chosen so each point travels
/// least, and rotation, size and position on their own tracks so a turning shape does not shrink on the way.
class Morph {
  Morph(Path from, Path to, {int points = 96}) {
    List<_Contour> contours(Path path) => [
      for (final metric in path.computeMetrics())
        if (metric.length > 0) _Contour.of(metric, points),
    ];
    final a = contours(from), b = contours(to);
    if (a.isEmpty || b.isEmpty) return;
    final flip = a.length > b.length;
    final (few, free) = flip ? (b, a) : (a, b);
    void track(_Contour x, _Contour y) => _tracks.add(flip ? _Track(y, x) : _Track(x, y));
    for (final x in few) {
      final near = _nearest(free, x.centre, (y) => y.centre);
      free.remove(near);
      track(x, near);
    }
    // An outline without a partner grows out of, or folds into, the nearest point of the others.
    for (final y in free) {
      final spot = _nearest(few.expand((x) => x.spots), y.centre, (p) => p);
      final dot = List.filled(points, spot);
      track(_Contour(dot, dot, dot, y.closed), y);
    }
  }

  final _tracks = <_Track>[];

  Path at(double t) {
    final path = Path();
    for (final track in _tracks) {
      path.addPolygon(track.at(t), track.closed);
    }
    return path;
  }
}

class _Track {
  factory _Track(_Contour a, _Contour b) {
    final closed = a.closed && b.closed;
    return _Track._(closed ? a.ring : a.line, closed ? b.ring : b.line, closed);
  }

  _Track._(List<Offset> start, List<Offset> end, this.closed)
    : fromCentre = _centre(start),
      toCentre = _centre(end),
      fromSize = _spread(start, _centre(start)),
      toSize = _spread(end, _centre(end)) {
    final target = _align(start, end);
    final (dot, cross) = _turn(start, target, 0);
    // One side is a dot: nothing to rotate.
    angle = fromSize < 1e-3 || toSize < 1e-3 ? 0 : atan2(cross, dot);
    from = [for (final p in start) (p - fromCentre) / _orOne(fromSize)];
    to = [for (final p in target) _turned((p - toCentre) / _orOne(toSize), -angle)];
  }

  final bool closed;
  final Offset fromCentre, toCentre;
  final double fromSize, toSize;
  late final double angle;
  late final List<Offset> from, to;

  List<Offset> at(double t) {
    final size = fromSize + (toSize - fromSize) * t;
    final centre = fromCentre + (toCentre - fromCentre) * t;
    return [
      for (var i = 0; i < from.length; i++) centre + _turned((from[i] + (to[i] - from[i]) * t) * size, angle * t),
    ];
  }

  (double, double) _turn(List<Offset> a, List<Offset> b, int shift) {
    var dot = 0.0, cross = 0.0;
    for (var i = 0; i < a.length; i++) {
      final p = a[i] - fromCentre, q = b[(i + shift) % b.length] - toCentre;
      dot += p.dx * q.dx + p.dy * q.dy;
      cross += p.dx * q.dy - p.dy * q.dx;
    }
    return (dot, cross);
  }

  /// A turn costs a little, so a circle does not spin into a square, while a bar that stands up really rotates.
  List<Offset> _align(List<Offset> a, List<Offset> b) {
    final area = _orOne(fromSize) * _orOne(toSize) * a.length;
    var best = b;
    var bestShift = 0;
    var least = double.infinity;
    for (final list in [b, b.reversed.toList()]) {
      for (var shift = 0; shift < (closed ? b.length : 1); shift++) {
        final (dot, cross) = _turn(a, list, shift);
        final turned = atan2(cross, dot) / pi;
        final cost = 2 - 2 * sqrt(dot * dot + cross * cross) / area + 0.15 * turned * turned;
        if (cost < least - 1e-9) {
          best = list;
          bestShift = shift;
          least = cost;
        }
      }
    }
    return [for (var i = 0; i < b.length; i++) best[(i + bestShift) % b.length]];
  }
}
