using System.Windows;
using System.Windows.Media.Animation;

namespace Aapm.Theme
{
    /// <summary>
    /// A physical AAPM spring as an easing function: the curve every other AAPM app runs, read from the solver. Give the
    /// animation this Duration, otherwise the spring is stretched. It cannot take over the speed of a drag.
    /// </summary>
    public sealed class AapmSpringEase : IEasingFunction
    {
        public AapmSpringEase()
            : this(AapmSpring.Settle)
        {
        }

        public AapmSpringEase(AapmSpring spring)
        {
            Spring = spring;
        }

        public AapmSpring Spring { get; set; }

        public Duration Duration
        {
            get { return new Duration(System.TimeSpan.FromMilliseconds(AapmSprings.Durations[(int)Spring])); }
        }

        public double Ease(double time)
        {
            double[] stops = AapmSprings.Stops[(int)Spring];
            int i = 2;
            while (i < stops.Length - 2 && stops[i] < time)
                i += 2;
            double share = (time - stops[i - 2]) / (stops[i] - stops[i - 2]);
            return stops[i - 1] + (stops[i + 1] - stops[i - 1]) * share;
        }

        public static DoubleAnimation Run(AapmSpring spring, double? from, double to)
        {
            AapmSpringEase ease = new AapmSpringEase(spring);
            return new DoubleAnimation { From = from, To = to, Duration = ease.Duration, EasingFunction = ease };
        }
    }
}
