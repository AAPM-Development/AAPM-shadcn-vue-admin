/** Flutter: Color, TextStyle, Cubic, SpringDescription. Dart has no reader for SVG paths, so outlines use the plain form. */
import { argb, lines, pascal, plainPath } from './shared.mjs'

const hex = value => `0x${argb(value).slice(2)}`
const cubic = p => `Cubic(${p.join(', ')})`
const pair = ([a, b]) => `(${a}, ${b})`

export function flutter(spec, { banner, parsePath }) {
  const head = what => banner(what, ['//', ''])
  const colorNames = [...Object.keys(spec.colors.light), ...Object.keys(spec.tones.light).map(hue => `tone${pascal(hue)}`)]
  const isTone = name => name.startsWith('tone')
  const scheme = s => lines([
    ...Object.entries(spec.colors[s]).map(([k, v]) => `${k}: Color(${hex(v)})`),
    ...Object.entries(spec.tones[s]).map(([hue, tone]) => `tone${pascal(hue)}: AapmTone(${Object.entries(tone).map(([role, v]) => `${role}: Color(${hex(v)})`).join(', ')})`),
  ], entry => `    ${entry},`)
  const { duration, stagger, spring, easing } = spec.motion
  const { press, enter, shake, pull, loader } = spec.kit
  const { orbit, pure } = loader
  const accent = part => loader.accent.includes(part) ? ', accent: true' : ''
  const outline = d => `'${plainPath(parsePath, d)}'`

  return {
    'lib/src/tokens.dart': `${head('colours, radius, spacing and type for Flutter')}import 'package:flutter/material.dart';

@immutable
class AapmTone {
  const AapmTone({required this.bg, required this.fg, required this.border, required this.dot});

  final Color bg, fg, border, dot;

  static AapmTone lerp(AapmTone a, AapmTone b, double t) => AapmTone(
    bg: Color.lerp(a.bg, b.bg, t)!,
    fg: Color.lerp(a.fg, b.fg, t)!,
    border: Color.lerp(a.border, b.border, t)!,
    dot: Color.lerp(a.dot, b.dot, t)!,
  );
}

/// Every AAPM colour. \`AapmColors.of(context)\` gives the ones of the theme around it.
@immutable
class AapmColors extends ThemeExtension<AapmColors> {
  const AapmColors({
${lines(colorNames, n => `    required this.${n},`)}
  });

${lines(colorNames, n => `  final ${isTone(n) ? 'AapmTone' : 'Color'} ${n};`)}

  static const light = AapmColors(
${scheme('light')}
  );

  static const dark = AapmColors(
${scheme('dark')}
  );

  static AapmColors of(BuildContext context) =>
      Theme.of(context).extension<AapmColors>() ?? (Theme.of(context).brightness == Brightness.dark ? dark : light);

  @override
  AapmColors copyWith() => this;

  @override
  AapmColors lerp(AapmColors? other, double t) => other == null
      ? this
      : AapmColors(
${lines(colorNames, n => `          ${n}: ${isTone(n) ? `AapmTone.lerp(${n}, other.${n}, t)` : `Color.lerp(${n}, other.${n}, t)!`},`)}
        );
}

abstract final class AapmRadius {
${lines(Object.entries(spec.radius), ([k, v]) => `  static const double ${k} = ${v};`)}
}

/// One spacing step; use multiples of it.
const double aapmSpace = ${spec.spacing};

/// Sizes and line heights. The families come from aapmTheme.
abstract final class AapmType {
${lines(Object.entries(spec.type), ([k, t]) => `  static const ${k} = TextStyle(fontSize: ${t.size}, height: ${t.line} / ${t.size});`)}
}
`,
    'lib/src/motion.dart': `${head('durations, easings and springs for Flutter')}import 'dart:math';

import 'package:flutter/animation.dart';
import 'package:flutter/physics.dart';

import 'outlines.dart';

abstract final class AapmDuration {
${lines(Object.entries(duration), ([k, v]) => `  static const ${k} = Duration(milliseconds: ${v});`)}
}

abstract final class AapmEasing {
${lines(Object.entries(easing), ([k, p]) => `  static const ${k} = ${cubic(p)};`)}
}

/// Physical springs: \`controller.animateWith(aapmSpringTo(AapmSpring.settle, from: controller.value, to: 1))\`.
abstract final class AapmSpring {
${lines(Object.entries(spring), ([k, s]) => `  static const ${k} = SpringDescription(mass: ${s.mass}, stiffness: ${s.stiffness}, damping: ${s.damping});`)}
}

/// The run of one spring. [velocity] is the speed of the finger that let go, in the unit of [from] and [to] per second.
SpringSimulation aapmSpringTo(SpringDescription spring, {required double from, required double to, double velocity = 0}) =>
    SpringSimulation(spring, from, to, velocity, snapToEnd: true);

/// How long item [index] of [count] waits: ${stagger.step} ms apart, the whole list started within ${stagger.cap} ms.
Duration aapmStaggerDelay(int index, int count) =>
    count > 1 ? Duration(microseconds: (index * min(${stagger.step * 1000}, ${stagger.cap * 1000} / (count - 1))).round()) : Duration.zero;

abstract final class Feel {
  static const pressScale = ${press.scale};
  static const enterRise = ${enter.rise.toFixed(1)};
  static const shake = Duration(milliseconds: ${shake.duration});
  static const shakeAmplitude = ${shake.amplitude.toFixed(1)};
  static const shakeSwings = <double>[${shake.swings.join(', ')}];
  static const shakeEasing = ${cubic(shake.easing)};
  static const pullGive = ${pull.give};
  static const pullCoast = ${pull.coast};
}

/// One part of the emblem in its wave: late by [delay] ms, from the first value to the second and back.
class WaitPart {
  const WaitPart(
    this.path, {
    required this.delay,
    required this.opacity,
    this.scale = (1, 1),
    this.y = (0, 0),
    this.origin = Offset.zero,
    this.accent = false,
  });

  final String path;
  final int delay;
  final (double, double) opacity, scale, y;
  final Offset origin;
  final bool accent;
}

abstract final class WaitOrbit {
  static const double box = ${orbit.box}, radius = ${orbit.radius}, trackWidth = ${orbit.trackWidth}, arcWidth = ${orbit.arcWidth};
  static const double lightFrom = ${orbit.light[0]}, lightTo = ${orbit.light[1]};
  static const emblem = Offset(${orbit.emblem.x}, ${orbit.emblem.y});
  static const double emblemScale = ${orbit.emblem.scale}, still = ${orbit.still};
  static const int spin = ${orbit.spin.duration}, arc = ${orbit.arc.duration}, breathe = ${orbit.breathe.duration}, wave = ${orbit.wave.duration};
  static const double spinDegrees = ${orbit.spin.degrees}, breatheScale = ${orbit.breathe.scale};
  static const arcEasing = ${cubic(orbit.arc.easing)};
  static const arcLength = <double>[${orbit.arc.length.join(', ')}];
  static const arcStart = <double>[${orbit.arc.start.join(', ')}];
  static const parts = [
${lines(Object.entries(orbit.wave.parts), ([k, p]) => `    WaitPart(AapmMark.${k}, delay: ${p.delay}, opacity: (1, ${p.opacity})${accent(k)}),`)}
  ];
}

abstract final class WaitPure {
  static const box = Rect.fromLTWH(${pure.box.join(', ')});
  static const int duration = ${pure.duration};
  static const peak = ${pure.peak};
  static const parts = [
${lines(Object.entries(pure.parts), ([k, p]) => `    WaitPart(AapmMark.${k}, delay: ${p.delay}, opacity: ${pair(p.opacity)}, scale: ${pair(p.scale)}, y: ${pair(p.y)}, origin: Offset(${p.origin.join(', ')})${accent(k)}),`)}
  ];
}

const waitEasing = ${cubic(loader.easing)};
`,
    'lib/src/outlines.dart': `${head('the emblem and the icon outlines')}/// An outline on a 24 grid, as path data with absolute M, L, C and Z only. Stroke outlines are drawn as lines, solid ones
/// are filled.
class AapmOutline {
  const AapmOutline(this.path, {this.solid = false});

  final String path;
  final bool solid;
}

abstract final class AapmGlyph {
${lines(Object.entries(spec.glyphs), ([k, d]) => `  static const ${k} = AapmOutline(${outline(d)});`)}
}

abstract final class AapmShape {
${lines(Object.entries(spec.shapes), ([k, d]) => `  static const ${k} = AapmOutline(${outline(d)}, solid: true);`)}
}

abstract final class AapmMark {
${lines(Object.entries(spec.mark), ([k, d]) => `  static const ${k} = ${outline(d)};`)}
}
`,
  }
}
