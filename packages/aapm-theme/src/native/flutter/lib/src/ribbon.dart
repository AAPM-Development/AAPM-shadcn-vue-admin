import 'dart:math';
import 'dart:typed_data';
import 'dart:ui' show Vertices;

import 'package:flutter/scheduler.dart';
import 'package:flutter/widgets.dart';

import 'theme.dart';
import 'tokens.dart';

/// The AAPM ribbon behind a sign-in card: the web's ribbon.ts, coloured per corner of its mesh. While [busy] the silk
/// flows faster and light runs along it. [tone] wears one app's colour instead of the brand's.
///
/// A colour per corner cannot carry the fine fibres of the web's shader. It comes to rest after 15 seconds and stands still
/// under reduced motion; it is decoration and says nothing to a screen reader.
class AapmRibbon extends StatefulWidget {
  const AapmRibbon({super.key, this.busy = false, this.tone});

  final bool busy;
  final Color? tone;

  @override
  State<AapmRibbon> createState() => _AapmRibbonState();
}

class _AapmRibbonState extends State<AapmRibbon> with SingleTickerProviderStateMixin {
  static const _rest = 15.0;

  final _silk = _Silk();
  late final Ticker _ticker = createTicker(_tick);
  var _last = Duration.zero;
  var _awake = 0.0;

  void _tick(Duration now) {
    // Soft silk needs no more than 30 pictures a second.
    if (now - _last < const Duration(milliseconds: 30)) return;
    final step = min(0.1, (now - _last).inMicroseconds / 1e6);
    _last = now;
    _awake = widget.busy ? 0 : _awake + step;
    _silk.advance(step, busy: widget.busy, asleep: _awake >= _rest);
    if (_awake >= _rest && _silk.pace < 0.01) _ticker.stop();
  }

  void _wake() {
    if (aapmReducedMotion(context)) {
      _ticker.stop();
      _silk.settle();
    } else if (!_ticker.isActive) {
      _last = Duration.zero;
      _awake = 0;
      _ticker.start();
    }
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _wake();
  }

  @override
  void didUpdateWidget(AapmRibbon old) {
    super.didUpdateWidget(old);
    if (old.busy != widget.busy) _wake();
  }

  @override
  void dispose() {
    _ticker.dispose();
    _silk.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final dark = AapmColors.of(context).background.computeLuminance() < 0.5;
    return ExcludeSemantics(
      child: RepaintBoundary(
        child: ClipRect(
          child: CustomPaint(size: Size.infinite, painter: _RibbonPainter(_silk, dark, widget.tone)),
        ),
      ),
    );
  }
}

class _RibbonPainter extends CustomPainter {
  _RibbonPainter(this.silk, this.dark, this.tone) : super(repaint: silk);

  final _Silk silk;
  final bool dark;
  final Color? tone;

  @override
  void paint(Canvas canvas, Size size) {
    if (!size.isEmpty) silk.draw(canvas, size, dark, tone);
  }

  @override
  bool shouldRepaint(_RibbonPainter old) => old.dark != dark || old.tone != tone;
}

const _long = 150, _wide = 24;
const _hurry = 3.4;
const _lap = 1.7, _lapFrom = -0.15, _lapTo = 1.65;

class _Silk extends ChangeNotifier {
  var pace = 1.0;
  var _clock = 6.0;
  var _opened = 0.0;
  var _rush = 0.0;
  var _head = _lapFrom;

  static const _count = (_long + 1) * (_wide + 1);
  final _places = Float32List(_count * 2);
  final _shades = Int32List(_count);
  final _corners = Uint16List.fromList([
    for (var i = 0; i < _long; i++)
      for (var j = 0; j < _wide; j++)
        for (final corner in const [0, _wide + 1, 1, 1, _wide + 1, _wide + 2]) i * (_wide + 1) + j + corner,
  ]);
  final _dye = Float64List(3);

  void settle() {
    _opened = 1;
    _rush = 0;
    notifyListeners();
  }

  void advance(double step, {required bool busy, required bool asleep}) {
    double ease(double rate) => min(1, step * rate);
    if (busy && _rush < 0.01) _head = _lapFrom;
    pace += ((busy ? _hurry : (asleep ? 0 : 1)) - pace) * ease(busy ? 4 : 1.5);
    _clock += step * pace;
    _opened = min(1, _opened + step / 1.8);
    _rush += ((busy ? 1 : 0) - _rush) * ease(5);
    // The light finishes its lap before it leaves, so a short wait never cuts it in half.
    if (_rush > 0.01) {
      _head += step * (_lapTo - _lapFrom) / _lap;
      if (_head > _lapTo) _head = _lapFrom;
    }
    notifyListeners();
  }

  /// The web's vertex shader.
  void draw(Canvas canvas, Size size, bool dark, Color? tone) {
    final shown = (1 - pow(1 - _opened, 3)) * 1.25;
    final aspect = size.width / size.height;
    final w = max(aspect, 1.5);
    final broad = 0.72 + 0.28 * _smooth(0.5, 1.6, aspect);
    var i = 0;
    for (var long = 0; long <= _long; long++) {
      final u = long / _long;
      final at = _path(u, w);
      final way = _path(u + 0.004, w) - _path(u - 0.004, w);
      final along = way / way.distance;
      final half = (0.50 + 0.16 * sin(u * 3.6 + 0.7 + _clock * 0.15)) * broad;
      for (var wide = 0; wide <= _wide; wide++) {
        final v = wide / _wide * 2 - 1;
        final turn = -0.75 + 3.5 * u + 0.34 * sin(u * 4.2 - _clock * 0.26) + 0.3 * v * sin(u * 3.4 + _clock * 0.19);
        final across = v * half * cos(turn) + 0.035 * sin(v * 2.6 + u * 7 + _clock * 0.4);
        final lengthwise = v * half * 0.32 * sin(turn);
        final x = at.dx - along.dy * across + along.dx * lengthwise;
        final y = at.dy + along.dx * across + along.dy * lengthwise;
        _places[i * 2] = (x / w * 0.5 + 0.5) * size.width;
        _places[i * 2 + 1] = (0.5 - y * 0.5) * size.height;
        _shades[i] = _shade(u, v, turn, shown, dark, tone);
        i++;
      }
    }
    final mesh = Vertices.raw(VertexMode.triangles, _places, colors: _shades, indices: _corners);
    canvas.drawVertices(mesh, BlendMode.dst, Paint());
    mesh.dispose();
  }

  Offset _path(double u, double w) {
    final k = 1 - u;
    final x = -1.3 * k * k * k - 0.45 * 3 * k * k * u + 0.2 * 3 * k * u * u + 1.35 * u * u * u;
    final y = -0.62 * k * k * k - 1.5 * 3 * k * k * u + 1.35 * 3 * k * u * u + 0.5 * u * u * u;
    return Offset(x * w, y + 0.05 * sin(u * 5 + _clock * 0.32));
  }

  void _towards(double r, double g, double b, double k) {
    _dye[0] += (r - _dye[0]) * k;
    _dye[1] += (g - _dye[1]) * k;
    _dye[2] += (b - _dye[2]) * k;
  }

  /// The fragment shader without its fibres, once per corner of the mesh.
  int _shade(double u, double v, double turn, double shown, bool dark, Color? tone) {
    final s = v * 0.5 + 0.5 + 0.13 * sin(u * 5.2 + _clock * 0.21) - 0.06;
    if (tone == null) {
      _dye.setAll(0, const [0.80, 0.94, 0.82]);
      _towards(0.36, 0.73, 0.42, _smooth(0.02, 0.3, s));
      _towards(0.12, 0.46, 0.22, _smooth(0.28, 0.52, s));
      _towards(0.62, 0.80, 0.36, _smooth(0.55, 0.74, s));
      _towards(0.98, 0.79, 0.36, _smooth(0.72, 0.87, s));
      _towards(0.93, 0.52, 0.27, _smooth(0.88, 1.02, s));
    } else {
      void wear(double depth, double k) => _towards(tone.r * depth, tone.g * depth, tone.b * depth, k);
      _dye.fillRange(0, 3, 1);
      wear(1, 0.28 + 0.72 * _smooth(0.02, 0.36, s));
      wear(0.56, _smooth(0.3, 0.56, s));
      wear(1, _smooth(0.58, 0.78, s));
      _towards(1, 1, 1, 0.5 * _smooth(0.8, 1.02, s));
    }
    _towards(0, 0, 0, 0.2 - 0.2 * _smooth(-0.35, 0.45, cos(turn + v * 0.55).abs()));
    _towards(1, 1, 1, pow(max(0, cos(turn - 0.55 + v * 0.8)), 18) * 0.34);
    final ahead = u - _head;
    _towards(1, 1, 1, exp(-ahead * ahead * (ahead > 0 ? 420 : 26)) * _rush * 0.49);
    if (dark) {
      _dye[0] *= 0.62;
      _dye[1] *= 0.74;
      _dye[2] *= 0.66;
    }
    final alpha = _smooth(-1, -0.35, v) * _smooth(1, 0.965, v) * _smooth(shown, shown - 0.22, u) * (dark ? 0.82 : 0.96);
    return Color.from(alpha: alpha, red: _dye[0], green: _dye[1], blue: _dye[2]).toARGB32();
  }
}

double _smooth(double from, double to, double x) {
  final t = ((x - from) / (to - from)).clamp(0.0, 1.0);
  return t * t * (3 - 2 * t);
}
