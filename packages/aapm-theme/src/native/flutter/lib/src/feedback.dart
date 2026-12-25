import 'package:flutter/gestures.dart';
import 'package:flutter/widgets.dart';

import 'motion.dart';
import 'theme.dart';

/// Everything that can be pressed gives 2% under the finger. Put it around any button; the button keeps its own tap.
/// Under reduced motion it dims instead.
class AapmPress extends StatefulWidget {
  const AapmPress({super.key, this.enabled = true, required this.child});

  final bool enabled;
  final Widget child;

  @override
  State<AapmPress> createState() => _AapmPressState();
}

class _AapmPressState extends State<AapmPress> with SingleTickerProviderStateMixin {
  late final _depth = AnimationController.unbounded(vsync: this);
  Offset? _finger;

  @override
  void dispose() {
    _depth.dispose();
    super.dispose();
  }

  void _down(PointerDownEvent event) {
    if (!widget.enabled) return;
    _finger = event.position;
    final reduced = aapmReducedMotion(context);
    _depth.animateTo(1, duration: reduced ? AapmDuration.reduced : AapmDuration.press, curve: reduced ? Curves.linear : AapmEasing.out);
  }

  void _up() {
    if (_finger == null) return;
    _finger = null;
    if (aapmReducedMotion(context)) {
      _depth.animateTo(0, duration: AapmDuration.reduced);
    } else {
      _depth.animateWith(aapmSpringTo(AapmSpring.snap, from: _depth.value, to: 0));
    }
  }

  @override
  Widget build(BuildContext context) {
    final reduced = aapmReducedMotion(context);
    return Listener(
      onPointerDown: _down,
      onPointerUp: (_) => _up(),
      onPointerCancel: (_) => _up(),
      // The finger is scrolling, not pressing.
      onPointerMove: (event) {
        if (_finger case final start? when (event.position - start).distance > kTouchSlop) _up();
      },
      child: AnimatedBuilder(
        animation: _depth,
        builder: (_, child) => reduced
            ? Opacity(opacity: 1 - 0.2 * _depth.value, child: child)
            : Transform.scale(scale: 1 + (Feel.pressScale - 1) * _depth.value, child: child),
        child: widget.child,
      ),
    );
  }
}

/// Rises into place once, item after item. For a short list that was just opened, not for the rows of a ListView.builder.
class AapmEnter extends StatefulWidget {
  const AapmEnter({super.key, this.index = 0, this.count = 1, required this.child});

  final int index, count;
  final Widget child;

  @override
  State<AapmEnter> createState() => _AapmEnterState();
}

class _AapmEnterState extends State<AapmEnter> with SingleTickerProviderStateMixin {
  // Preserve: with animations removed Flutter would run the short fade twenty times faster.
  late final _run = AnimationController(vsync: this, animationBehavior: AnimationBehavior.preserve);
  Animation<double>? _shown;
  var _rise = Feel.enterRise;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_shown != null) return;
    final reduced = aapmReducedMotion(context);
    final wait = reduced ? Duration.zero : aapmStaggerDelay(widget.index, widget.count);
    final total = wait + (reduced ? AapmDuration.reduced : AapmDuration.enter);
    if (reduced) _rise = 0;
    _shown = CurvedAnimation(
      parent: _run,
      curve: Interval(wait.inMicroseconds / total.inMicroseconds, 1, curve: reduced ? Curves.linear : AapmEasing.out),
    );
    _run
      ..duration = total
      ..forward();
  }

  @override
  void dispose() {
    _run.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => FadeTransition(
    opacity: _shown!,
    child: AnimatedBuilder(
      animation: _run,
      builder: (_, child) => Transform.translate(offset: Offset(0, (1 - _shown!.value) * _rise), child: child),
      child: widget.child,
    ),
  );
}

/// Refused: the field that is wrong shakes once, label and message with it. Raise [attempts] on every refused submit.
/// Under reduced motion the field blinks instead.
class AapmShake extends StatefulWidget {
  const AapmShake({super.key, required this.attempts, required this.child});

  final int attempts;
  final Widget child;

  @override
  State<AapmShake> createState() => _AapmShakeState();
}

class _AapmShakeState extends State<AapmShake> with SingleTickerProviderStateMixin {
  static final _swing = TweenSequence<double>([
    for (var i = 1; i < Feel.shakeSwings.length; i++)
      TweenSequenceItem(
        tween: Tween(begin: Feel.shakeSwings[i - 1], end: Feel.shakeSwings[i]).chain(CurveTween(curve: Feel.shakeEasing)),
        weight: 1,
      ),
  ]);

  late final _run = AnimationController(vsync: this, value: 1, animationBehavior: AnimationBehavior.preserve);

  @override
  void didUpdateWidget(AapmShake old) {
    super.didUpdateWidget(old);
    if (old.attempts == widget.attempts) return;
    _run
      ..duration = aapmReducedMotion(context) ? AapmDuration.reduced : Feel.shake
      ..forward(from: 0);
  }

  @override
  void dispose() {
    _run.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final reduced = aapmReducedMotion(context);
    return AnimatedBuilder(
      animation: _run,
      builder: (_, child) => reduced
          ? Opacity(opacity: 0.4 + 0.6 * _run.value, child: child)
          : Transform.translate(offset: Offset(_swing.evaluate(_run) * Feel.shakeAmplitude, 0), child: child),
      child: widget.child,
    );
  }
}
