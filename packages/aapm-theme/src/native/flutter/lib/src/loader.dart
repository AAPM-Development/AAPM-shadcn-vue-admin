import 'dart:math';

import 'package:flutter/scheduler.dart';
import 'package:flutter/widgets.dart';

import 'motion.dart';
import 'shape.dart';
import 'theme.dart';
import 'tokens.dart';

/// `orbit`: a region or a page that waits. `pure`: the emblem alone, inside a button; pass its text colour as `mark` and
/// `accent`.
enum AapmLoaderKind { orbit, pure }

/// The AAPM mark of every wait. It stands still, but visible, under reduced motion.
class AapmLoader extends StatefulWidget {
  const AapmLoader({super.key, this.kind = AapmLoaderKind.orbit, this.size, this.mark, this.accent, this.track, this.label = 'Memuat data'});

  final AapmLoaderKind kind;

  /// 48 for the orbit and 20 for the pure mark, unless given.
  final double? size;
  final Color? mark, accent, track;
  final String label;

  @override
  State<AapmLoader> createState() => _AapmLoaderState();
}

class _AapmLoaderState extends State<AapmLoader> with SingleTickerProviderStateMixin {
  /// Milliseconds since the loader appeared; null when nothing may move.
  final _clock = ValueNotifier<double?>(null);
  late final Ticker _ticker = createTicker((elapsed) => _clock.value = elapsed.inMicroseconds / 1000);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final still = aapmReducedMotion(context);
    if (still == !_ticker.isActive) return;
    if (still) {
      _ticker.stop();
      _clock.value = null;
    } else {
      _ticker.start();
    }
  }

  @override
  void dispose() {
    _ticker.dispose();
    _clock.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final colors = AapmColors.of(context);
    final mark = widget.mark ?? colors.waitMark;
    final accent = widget.accent ?? colors.waitAccent;
    final orbit = widget.kind == AapmLoaderKind.orbit;
    return Semantics(
      label: widget.label,
      child: RepaintBoundary(
        child: CustomPaint(
          size: Size.square(widget.size ?? (orbit ? 48 : 20)),
          painter: orbit ? _Orbit(_clock, mark, accent, widget.track ?? colors.waitTrack) : _Pure(_clock, mark, accent),
        ),
      ),
    );
  }
}

final _outlines = <String, Path>{};

Path _outline(WaitPart part) => _outlines.putIfAbsent(part.path, () => parseOutline(part.path)..fillType = PathFillType.evenOdd);

/// 0 at rest, 1 at the [peak] of its period, 0 again at the end; each way with the same easing.
double _swell(double ms, int delay, int period, [double peak = 0.5]) {
  final at = max(0, ms - delay) % period / period;
  return at < peak ? waitEasing.transform(at / peak) : 1 - waitEasing.transform((at - peak) / (1 - peak));
}

double _mix((double, double) range, double k) => range.$1 + (range.$2 - range.$1) * k;

abstract class _Mark extends CustomPainter {
  _Mark(this.clock, this.mark, this.accent) : super(repaint: clock);

  final ValueNotifier<double?> clock;
  final Color mark, accent;

  Paint fill(WaitPart part, double opacity) {
    final color = part.accent ? accent : mark;
    return Paint()..color = color.withValues(alpha: color.a * opacity);
  }

  @override
  bool shouldRepaint(_Mark old) => old.mark != mark || old.accent != accent;
}

class _Orbit extends _Mark {
  _Orbit(super.clock, super.mark, super.accent, this.track);

  final Color track;

  @override
  void paint(Canvas canvas, Size size) {
    final ms = clock.value;
    const middle = Offset(WaitOrbit.box / 2, WaitOrbit.box / 2);
    canvas.scale(size.shortestSide / WaitOrbit.box);
    Paint line(double width) => Paint()
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round
      ..strokeWidth = width;
    canvas.drawCircle(middle, WaitOrbit.radius, line(WaitOrbit.trackWidth)..color = track);

    var start = 0.0;
    var length = WaitOrbit.still;
    if (ms != null) {
      final at = ms % WaitOrbit.arc / WaitOrbit.arc * 2;
      final half = at < 1 ? 0 : 1;
      final k = WaitOrbit.arcEasing.transform(at - half);
      start = _mix((WaitOrbit.arcStart[half], WaitOrbit.arcStart[half + 1]), k);
      length = _mix((WaitOrbit.arcLength[half], WaitOrbit.arcLength[half + 1]), k);
    }
    canvas.save();
    canvas.translate(middle.dx, middle.dy);
    if (ms != null) canvas.rotate(ms % WaitOrbit.spin / WaitOrbit.spin * WaitOrbit.spinDegrees * pi / 180);
    canvas.translate(-middle.dx, -middle.dy);
    const lit = Rect.fromLTRB(WaitOrbit.lightFrom, WaitOrbit.lightFrom, WaitOrbit.lightTo, WaitOrbit.lightTo);
    canvas.drawArc(
      Rect.fromCircle(center: middle, radius: WaitOrbit.radius),
      start / 50 * pi,
      length / 50 * pi,
      false,
      line(WaitOrbit.arcWidth)
        ..shader = LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [mark, accent]).createShader(lit),
    );
    canvas.restore();

    canvas.translate(middle.dx, middle.dy);
    if (ms != null) canvas.scale(_mix((1, WaitOrbit.breatheScale), _swell(ms, 0, WaitOrbit.breathe)));
    canvas.translate(WaitOrbit.emblem.dx - middle.dx, WaitOrbit.emblem.dy - middle.dy);
    canvas.scale(WaitOrbit.emblemScale);
    for (final part in WaitOrbit.parts) {
      canvas.drawPath(_outline(part), fill(part, ms == null ? 1 : _mix(part.opacity, _swell(ms, part.delay, WaitOrbit.wave))));
    }
  }

  @override
  bool shouldRepaint(_Orbit old) => super.shouldRepaint(old) || old.track != track;
}

class _Pure extends _Mark {
  _Pure(super.clock, super.mark, super.accent);

  @override
  void paint(Canvas canvas, Size size) {
    final ms = clock.value;
    const box = WaitPure.box;
    final fit = min(size.width / box.width, size.height / box.height);
    canvas.translate((size.width - box.width * fit) / 2, (size.height - box.height * fit) / 2);
    canvas.scale(fit);
    canvas.translate(-box.left, -box.top);
    for (final part in WaitPure.parts) {
      if (ms == null) {
        canvas.drawPath(_outline(part), fill(part, 1));
        continue;
      }
      final k = _swell(ms, part.delay, WaitPure.duration, WaitPure.peak);
      canvas.save();
      canvas.translate(part.origin.dx, part.origin.dy + _mix(part.y, k));
      canvas.scale(_mix(part.scale, k));
      canvas.translate(-part.origin.dx, -part.origin.dy);
      canvas.drawPath(_outline(part), fill(part, _mix(part.opacity, k)));
      canvas.restore();
    }
  }
}
