import 'package:flutter/material.dart';

import 'motion.dart';
import 'theme.dart';
import 'tokens.dart';

/// Resistance past an edge: the further you pull, the less it gives.
double aapmRubberband(double over, double size) =>
    size == 0 ? 0 : over.sign * (1 - 1 / (over.abs() * Feel.pullGive / size + 1)) * size;

/// Choices near the thumb, as a route: Back, the area behind it and a pull close it, and the result of
/// `Navigator.pop(context, value)` comes back.
///
/// The sheet follows the finger 1:1, resists being pulled above its place, and on release takes over the speed of the
/// finger. A part that scrolls keeps its own drag; pull the handle or a part that does not.
Future<T?> showAapmSheet<T>(BuildContext context, {required String label, required WidgetBuilder builder}) =>
    Navigator.of(context).push(_SheetRoute<T>(label, builder, reduced: aapmReducedMotion(context)));

class _SheetRoute<T> extends PopupRoute<T> {
  _SheetRoute(this.label, this.builder, {required this.reduced});

  final String label;
  final WidgetBuilder builder;
  final bool reduced;

  @override
  Color get barrierColor => Colors.black.withValues(alpha: 0.4);
  @override
  bool get barrierDismissible => true;
  @override
  String get barrierLabel => 'Tutup';
  @override
  Duration get transitionDuration => AapmDuration.reduced;

  /// 0 below the edge, 1 in place, a little more while it is pulled up or overshoots.
  AnimationController get place => controller!;

  @override
  AnimationController createAnimationController() => reduced
      ? AnimationController(duration: transitionDuration, vsync: navigator!, animationBehavior: AnimationBehavior.preserve)
      : AnimationController.unbounded(vsync: navigator!);

  @override
  Animation<double> createAnimation() => super.createAnimation().drive(Animatable.fromCallback((t) => t.clamp(0, 1)));

  @override
  Simulation? createSimulation({required bool forward}) => reduced ? null : _run(forward ? 1 : 0, place.velocity);

  Simulation _run(double to, double velocity) =>
      aapmSpringTo(AapmSpring.sheet, from: place.value, to: to, velocity: velocity.clamp(-40, 40));

  void release({required double velocity, required bool away}) {
    place.animateWith(_run(1, velocity));
    // Asks, like Back does. A PopScope that refuses leaves the sheet on its way back up.
    if (away) navigator!.maybePop();
  }

  @override
  Widget buildPage(BuildContext context, Animation<double> animation, Animation<double> secondaryAnimation) =>
      _Sheet(this, builder);
}

class _Sheet extends StatefulWidget {
  const _Sheet(this.route, this.builder);

  final _SheetRoute<dynamic> route;
  final WidgetBuilder builder;

  @override
  State<_Sheet> createState() => _SheetState();
}

class _SheetState extends State<_Sheet> {
  final _surface = GlobalKey();
  var _pull = 0.0;

  double get _height => _surface.currentContext!.size!.height;

  @override
  Widget build(BuildContext context) {
    final route = widget.route;
    final colors = AapmColors.of(context);
    final handle = Center(
      child: Container(
        width: aapmSpace * 9,
        height: aapmSpace,
        margin: const EdgeInsets.symmetric(vertical: aapmSpace * 3),
        decoration: BoxDecoration(color: colors.border, borderRadius: BorderRadius.circular(aapmSpace / 2)),
      ),
    );
    final surface = Stack(
      key: _surface,
      clipBehavior: Clip.none,
      children: [
        // The surface goes on below the edge, so an overshoot or a pull upwards never shows a gap.
        Positioned(left: 0, right: 0, bottom: -500, height: 501, child: ColoredBox(color: colors.popover)),
        Material(
          color: colors.popover,
          borderRadius: const BorderRadius.vertical(top: Radius.circular(AapmRadius.shell)),
          child: SafeArea(
            top: false,
            child: Column(mainAxisSize: MainAxisSize.min, children: [handle, Flexible(child: widget.builder(context))]),
          ),
        ),
      ],
    );
    return Padding(
      padding: EdgeInsets.only(top: MediaQuery.paddingOf(context).top, bottom: MediaQuery.viewInsetsOf(context).bottom),
      child: Align(
        alignment: Alignment.bottomCenter,
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 640),
          child: Semantics(
            scopesRoute: true,
            namesRoute: true,
            explicitChildNodes: true,
            label: route.label,
            child: AnimatedBuilder(
              animation: route.place,
              builder: (_, child) => route.reduced
                  ? Opacity(opacity: route.place.value, child: child)
                  : FractionalTranslation(translation: Offset(0, 1 - route.place.value), child: child),
              child: GestureDetector(
                onVerticalDragStart: route.reduced ? null : (_) => _pull = (1 - route.place.value) * _height,
                onVerticalDragUpdate: route.reduced
                    ? null
                    : (drag) {
                        _pull += drag.primaryDelta!;
                        route.place.value = 1 - (_pull < 0 ? aapmRubberband(_pull, _height) : _pull) / _height;
                      },
                onVerticalDragEnd: route.reduced
                    ? null
                    : (drag) {
                        final speed = drag.primaryVelocity!;
                        route.release(velocity: -speed / _height, away: _pull + speed * Feel.pullCoast > _height / 3);
                      },
                child: surface,
              ),
            ),
          ),
        ),
      ),
    );
  }
}
