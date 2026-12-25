import 'package:flutter/widgets.dart';

import 'motion.dart';
import 'theme.dart';

final _digit = RegExp('[0-9]');

/// Digits that roll from the old figure to the new one, up when it grows and down when it falls. [text] is the finished
/// figure ("Rp 1.250.000"): format it once, with intl's `NumberFormat.decimalPattern('id_ID')`.
class AapmRollingNumber extends StatefulWidget {
  const AapmRollingNumber(this.text, {super.key, this.style});

  final String text;
  final TextStyle? style;

  @override
  State<AapmRollingNumber> createState() => _AapmRollingNumberState();
}

class _AapmRollingNumberState extends State<AapmRollingNumber> {
  var _rises = true;

  @override
  void didUpdateWidget(AapmRollingNumber old) {
    super.didUpdateWidget(old);
    if (old.text != widget.text) _rises = _grows(old.text, widget.text);
  }

  static bool _grows(String before, String now) {
    final [a, b] = [
      for (final text in [before, now]) text.replaceAll(RegExp('[^0-9]'), '').replaceFirst(RegExp('^0+'), ''),
    ];
    return a.length == b.length ? b.compareTo(a) > 0 : b.length > a.length;
  }

  @override
  Widget build(BuildContext context) {
    final style = DefaultTextStyle.of(
      context,
    ).style.merge(widget.style).copyWith(fontFeatures: const [FontFeature.tabularFigures()]);
    final signs = widget.text.split('');
    return Semantics(
      label: widget.text,
      excludeSemantics: true,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (final (i, sign) in signs.indexed)
            // Counted from the right: the units stay the units when a figure gains a digit.
            _digit.hasMatch(sign)
                ? _Digit(int.parse(sign), rises: _rises, style: style, key: ValueKey(signs.length - i))
                : Text(sign, style: style, key: ValueKey(signs.length - i)),
        ],
      ),
    );
  }
}

class _Digit extends StatefulWidget {
  const _Digit(this.value, {required this.rises, required this.style, super.key});

  final int value;
  final bool rises;
  final TextStyle style;

  @override
  State<_Digit> createState() => _DigitState();
}

class _DigitState extends State<_Digit> with SingleTickerProviderStateMixin {
  // Turns like the wheel of a counter: it keeps going past 9 and comes round to 0.
  late int _rest = widget.value;
  late final _wheel = AnimationController.unbounded(vsync: this, value: _rest.toDouble());

  @override
  void didUpdateWidget(_Digit old) {
    super.didUpdateWidget(old);
    final steps = widget.rises ? (widget.value - _rest) % 10 : -((_rest - widget.value) % 10);
    if (steps == 0) return;
    _rest += steps;
    if (aapmReducedMotion(context)) {
      _wheel.value = _rest.toDouble();
    } else {
      _wheel.animateWith(aapmSpringTo(AapmSpring.soft, from: _wheel.value, to: _rest.toDouble()));
    }
  }

  @override
  void dispose() {
    _wheel.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final painter = _Wheel(_wheel, widget.style, MediaQuery.textScalerOf(context));
    return ClipRect(child: CustomPaint(size: painter.cell, painter: painter));
  }
}

class _Wheel extends CustomPainter {
  _Wheel(this.wheel, this.style, this.scaler) : super(repaint: wheel);

  final Animation<double> wheel;
  final TextStyle style;
  final TextScaler scaler;
  late final Size cell = _draw(0, null, Offset.zero);

  /// Measures the digit, and paints it in the middle of its cell when there is a canvas.
  Size _draw(int digit, Canvas? canvas, Offset at) {
    final text = TextPainter(
      text: TextSpan(text: '$digit', style: style),
      textDirection: TextDirection.ltr,
      textScaler: scaler,
    )..layout();
    final size = text.size;
    if (canvas != null) text.paint(canvas, at.translate((cell.width - size.width) / 2, 0));
    text.dispose();
    return size;
  }

  @override
  void paint(Canvas canvas, Size size) {
    final top = wheel.value.floor();
    for (var step = 0; step < 2; step++) {
      _draw((top + step) % 10, canvas, Offset(0, (step - (wheel.value - top)) * size.height));
    }
  }

  @override
  bool shouldRepaint(_Wheel old) => old.style != style || old.scaler != scaler;
}
