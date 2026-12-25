import 'package:flutter/widgets.dart';

import 'motion.dart';
import 'outlines.dart';
import 'shape.dart';
import 'theme.dart';

final _outlines = <String, Path>{};

Path _pathOf(AapmOutline outline) => _outlines.putIfAbsent(outline.path, () => parseOutline(outline.path));

/// An icon that turns into the next one: play to pause, menu to close, copy to check. Changing [outline] half way starts
/// from the shape on screen. Name the control it sits in; the icon itself says nothing to a screen reader.
class AapmMorphIcon extends StatefulWidget {
  const AapmMorphIcon(this.outline, {super.key, this.size, this.color, this.spring = AapmSpring.settle});

  final AapmOutline outline;

  /// Size and colour of the [IconTheme] around it, unless given.
  final double? size;
  final Color? color;
  final SpringDescription spring;

  @override
  State<AapmMorphIcon> createState() => _AapmMorphIconState();
}

class _AapmMorphIconState extends State<AapmMorphIcon> with SingleTickerProviderStateMixin {
  late final _progress = AnimationController.unbounded(vsync: this, value: 1);
  Morph? _morph;

  Path get _shown => _progress.isAnimating ? _morph!.at(_progress.value) : _pathOf(widget.outline);

  @override
  void didUpdateWidget(AapmMorphIcon old) {
    super.didUpdateWidget(old);
    if (old.outline.path == widget.outline.path) return;
    final from = _progress.isAnimating ? _morph!.at(_progress.value) : _pathOf(old.outline);
    if (aapmReducedMotion(context)) {
      _progress.stop();
      return;
    }
    _morph = Morph(from, _pathOf(widget.outline));
    _progress.animateWith(aapmSpringTo(widget.spring, from: 0, to: 1));
  }

  @override
  void dispose() {
    _progress.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final icon = IconTheme.of(context);
    return CustomPaint(
      size: Size.square(widget.size ?? icon.size!),
      painter: _Glyph(_progress, () => _shown, widget.color ?? icon.color!, widget.outline.solid),
    );
  }
}

class _Glyph extends CustomPainter {
  _Glyph(Listenable progress, this.shape, this.color, this.solid) : super(repaint: progress);

  final Path Function() shape;
  final Color color;
  final bool solid;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.scale(size.shortestSide / 24);
    canvas.drawPath(
      shape(),
      Paint()
        ..color = color
        ..style = solid ? PaintingStyle.fill : PaintingStyle.stroke
        ..strokeWidth = 2
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round,
    );
  }

  @override
  bool shouldRepaint(_Glyph old) => true;
}
