/** WPF: C# 5, so the same files compile from .NET Framework to today's .NET. Colours become a ResourceDictionary. */
import { argb, lines, pascal } from './shared.mjs'

const doubles = list => `{ ${list.join(', ')} }`

/** WPF has no spring. The curve the web runs as linear() becomes pairs of time and value for an easing function. */
export function springStops(linear) {
  const stops = linear.slice('linear('.length, -1).split(', ').map(stop => stop.split(' '))
  return stops.map(([value, at], i) => [at ? +(Number.parseFloat(at) / 100).toFixed(4) : i ? 1 : 0, Number(value)])
}

export function wpf(spec, { banner, springLinear, springDuration }) {
  const file = (what, using, body) => `${banner(what, ['//', ''])}${lines(using, u => `using ${u};`)}\n\nnamespace Aapm.Theme\n{\n${body}\n}\n`
  const { duration, stagger, spring, easing } = spec.motion
  const { press, enter, shake, loader } = spec.kit
  const { orbit, pure } = loader
  const scheme = s => lines([
    ...Object.entries(spec.colors[s]),
    ...Object.entries(spec.tones[s]).flatMap(([hue, tone]) => Object.entries(tone).map(([role, v]) => [`tone${pascal(hue)}${pascal(role)}`, v])),
  ], ([k, v]) => `            { "Aapm${pascal(k)}", ${argb(v)} },`)
  const spline = p => `Curve.Of(${p.join(', ')})`
  const part = (k, p) => `            new WaitPart(AapmMark.${pascal(k)}, ${p.delay}, ${loader.accent.includes(k)}, ${[p.opacity, p.scale, p.y, p.origin].flat().join(', ')}),`

  return {
    'AapmTokens.cs': file('colours, radius, spacing and type for WPF', ['System.Collections.Generic', 'System.Windows', 'System.Windows.Media'], `    /// <summary>0xAARRGGBB per resource key. AapmTheme turns them into brushes.</summary>
    internal static class AapmPalette
    {
        internal static readonly Dictionary<string, uint> Light = new Dictionary<string, uint>
        {
${scheme('light')}
        };

        internal static readonly Dictionary<string, uint> Dark = new Dictionary<string, uint>
        {
${scheme('dark')}
        };
    }

    public static class AapmRadius
    {
${lines(Object.entries(spec.radius), ([k, v]) => `        public static readonly CornerRadius ${pascal(k)} = new CornerRadius(${v});`)}
    }

    public static class AapmSpace
    {
        /// <summary>One spacing step; use multiples of it.</summary>
        public const double Unit = ${spec.spacing};
    }

    /// <summary>Sizes and line heights in device-independent pixels. Without the AAPM fonts Windows shows Segoe UI.</summary>
    public static class AapmType
    {
        public static readonly FontFamily Sans = new FontFamily("${spec.font.sans}, Segoe UI");
        public static readonly FontFamily Display = new FontFamily("${spec.font.display}, ${spec.font.sans}, Segoe UI");
${lines(Object.entries(spec.type), ([k, t]) => `        public const double ${pascal(k)} = ${t.size};\n        public const double ${pascal(k)}Line = ${t.line};`)}
    }`),
    'AapmMotion.cs': file('durations, easings and springs for WPF', ['System', 'System.Windows.Media.Animation'], `    /// <summary>Milliseconds.</summary>
    public static class AapmDuration
    {
${lines(Object.entries(duration), ([k, v]) => `        public const int ${pascal(k)} = ${v};`)}
    }

    public static class AapmEasing
    {
${lines(Object.entries(easing), ([k, p]) => `        public static readonly KeySpline ${pascal(k)} = ${spline(p)};`)}
    }

    internal static class Curve
    {
        internal static KeySpline Of(double x1, double y1, double x2, double y2)
        {
            KeySpline curve = new KeySpline(x1, y1, x2, y2);
            curve.Freeze();
            return curve;
        }
    }

    public enum AapmSpring { ${Object.keys(spring).map(pascal).join(', ')} }

    internal static class AapmSprings
    {
        /// <summary>Milliseconds until each spring is at rest.</summary>
        internal static readonly int[] Durations = ${doubles(Object.values(spring).map(springDuration))};

        /// <summary>Time and value of each spring, both 0 to 1 (pop passes 1 on its way).</summary>
        internal static readonly double[][] Stops =
        {
${lines(Object.entries(spring), ([k, s]) => `            // ${k}: stiffness ${s.stiffness}, damping ${s.damping}, mass ${s.mass}\n            new double[] ${doubles(springStops(springLinear(s)).flat())},`)}
        };
    }

    public static class AapmStagger
    {
        /// <summary>Milliseconds item index of count waits: ${stagger.step} apart, the whole list started within ${stagger.cap}.</summary>
        public static double Delay(int index, int count)
        {
            return count > 1 ? index * Math.Min(${stagger.step}.0, ${stagger.cap}.0 / (count - 1)) : 0;
        }
    }

    internal static class Feel
    {
        internal const double PressScale = ${press.scale};
        internal const double EnterRise = ${enter.rise};
        internal const int ShakeMs = ${shake.duration};
        internal const double ShakeAmplitude = ${shake.amplitude};
        internal static readonly double[] ShakeSwings = ${doubles(shake.swings)};
        internal static readonly KeySpline ShakeEasing = ${spline(shake.easing)};
    }

    /// <summary>One part of the emblem in its wave: late by Delay ms, from the first value to the second and back.</summary>
    internal sealed class WaitPart
    {
        internal readonly string Path;
        internal readonly double Delay, Opacity0, Opacity1, Scale0, Scale1, Y0, Y1, OriginX, OriginY;
        internal readonly bool Accent;

        internal WaitPart(string path, double delay, bool accent, double opacity0, double opacity1, double scale0 = 1, double scale1 = 1, double y0 = 0, double y1 = 0, double originX = 0, double originY = 0)
        {
            Path = path;
            Delay = delay;
            Accent = accent;
            Opacity0 = opacity0;
            Opacity1 = opacity1;
            Scale0 = scale0;
            Scale1 = scale1;
            Y0 = y0;
            Y1 = y1;
            OriginX = originX;
            OriginY = originY;
        }
    }

    internal static class WaitOrbit
    {
        internal const double Box = ${orbit.box}, Radius = ${orbit.radius}, TrackWidth = ${orbit.trackWidth}, ArcWidth = ${orbit.arcWidth}, LightFrom = ${orbit.light[0]}, LightTo = ${orbit.light[1]};
        internal const double EmblemX = ${orbit.emblem.x}, EmblemY = ${orbit.emblem.y}, EmblemScale = ${orbit.emblem.scale}, Still = ${orbit.still};
        internal const double SpinMs = ${orbit.spin.duration}, SpinDegrees = ${orbit.spin.degrees}, ArcMs = ${orbit.arc.duration}, BreatheMs = ${orbit.breathe.duration}, BreatheScale = ${orbit.breathe.scale}, WaveMs = ${orbit.wave.duration};
        internal static readonly double[] ArcLength = ${doubles(orbit.arc.length)};
        internal static readonly double[] ArcStart = ${doubles(orbit.arc.start)};
        internal static readonly KeySpline ArcEasing = ${spline(orbit.arc.easing)};
        internal static readonly KeySpline Easing = ${spline(loader.easing)};
        internal static readonly WaitPart[] Parts =
        {
${lines(Object.entries(orbit.wave.parts), ([k, p]) => part(k, { delay: p.delay, opacity: [1, p.opacity], scale: [], y: [], origin: [] }))}
        };
    }

    internal static class WaitPure
    {
        internal const double X = ${pure.box[0]}, Y = ${pure.box[1]}, Width = ${pure.box[2]}, Height = ${pure.box[3]}, Ms = ${pure.duration}, Peak = ${pure.peak};
        internal static readonly WaitPart[] Parts =
        {
${lines(Object.entries(pure.parts), ([k, p]) => part(k, p))}
        };
    }`),
    'AapmOutlines.cs': file('the emblem and the icon outlines', ['System.Windows.Media'], `    /// <summary>An outline on a 24 grid. Stroke outlines are drawn as lines, solid ones are filled.</summary>
    public sealed class AapmOutline
    {
        internal readonly Geometry Shape;
        internal readonly bool Solid;

        internal AapmOutline(string path, bool solid)
        {
            Shape = Geometry.Parse(path);
            Shape.Freeze();
            Solid = solid;
        }
    }

    public static class AapmGlyph
    {
${lines(Object.entries(spec.glyphs), ([k, d]) => `        public static readonly AapmOutline ${pascal(k)} = new AapmOutline("${d}", false);`)}
    }

    public static class AapmShape
    {
${lines(Object.entries(spec.shapes), ([k, d]) => `        public static readonly AapmOutline ${pascal(k)} = new AapmOutline("${d}", true);`)}
    }

    internal static class AapmMark
    {
${lines(Object.entries(spec.mark), ([k, d]) => `        internal const string ${pascal(k)} = "${d}";`)}
    }`),
  }
}
