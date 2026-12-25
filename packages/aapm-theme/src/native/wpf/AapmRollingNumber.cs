using System;
using System.Globalization;
using System.Linq;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Automation.Peers;
using System.Windows.Controls;
using System.Windows.Media;

namespace Aapm.Theme
{
    /// <summary>
    /// Digits that roll from the old figure to the new one, up when it grows and down when it falls. Text is the finished
    /// figure: value.ToString("N0", new CultureInfo("id-ID")).
    /// </summary>
    public sealed class AapmRollingNumber : Control
    {
        public static readonly DependencyProperty TextProperty = DependencyProperty.Register("Text", typeof(string), typeof(AapmRollingNumber), new FrameworkPropertyMetadata("", FrameworkPropertyMetadataOptions.AffectsMeasure | FrameworkPropertyMetadataOptions.AffectsRender, OnText));
        private static readonly DependencyProperty ProgressProperty = DependencyProperty.Register("Progress", typeof(double), typeof(AapmRollingNumber), new FrameworkPropertyMetadata(1.0, FrameworkPropertyMetadataOptions.AffectsRender));

        // One wheel per sign, counted from the right: the units stay the units when a figure gains a digit.
        private double[] from = new double[0];
        private double[] to = new double[0];

        public AapmRollingNumber()
        {
            Focusable = false;
        }

        public string Text
        {
            get { return (string)GetValue(TextProperty); }
            set { SetValue(TextProperty, value); }
        }

        protected override AutomationPeer OnCreateAutomationPeer()
        {
            return new Peer(this);
        }

        protected override Size MeasureOverride(Size available)
        {
            return new Size(Text.Sum(sign => Width(sign)), Sign('0').Height);
        }

        protected override void OnRender(DrawingContext dc)
        {
            double progress = (double)GetValue(ProgressProperty);
            double height = Sign('0').Height;
            double x = 0;
            for (int i = 0; i < Text.Length; i++)
            {
                char sign = Text[i];
                double width = Width(sign);
                if (!IsDigit(sign))
                {
                    dc.DrawText(Sign(sign), new Point(x, 0));
                    x += width;
                    continue;
                }
                double wheel = At(Text.Length - 1 - i, progress);
                double top = Math.Floor(wheel);
                dc.PushClip(new RectangleGeometry(new Rect(x, 0, width, height)));
                for (int step = 0; step < 2; step++)
                {
                    FormattedText digit = Sign((char)('0' + Turn((int)top + step)));
                    dc.DrawText(digit, new Point(x + (width - digit.Width) / 2, (step - (wheel - top)) * height));
                }
                dc.Pop();
                x += width;
            }
        }

        private static void OnText(DependencyObject target, DependencyPropertyChangedEventArgs e)
        {
            ((AapmRollingNumber)target).Roll((string)e.OldValue ?? "", (string)e.NewValue ?? "");
        }

        private void Roll(string before, string now)
        {
            double progress = (double)GetValue(ProgressProperty);
            bool rises = Grows(before, now);
            double[] start = new double[now.Length];
            double[] end = new double[now.Length];
            for (int place = 0; place < now.Length; place++)
            {
                char sign = now[now.Length - 1 - place];
                if (!IsDigit(sign))
                    continue;
                int digit = sign - '0';
                bool rolled = place < before.Length && IsDigit(before[before.Length - 1 - place]);
                start[place] = rolled ? At(place, progress) : 0;
                double rest = rolled ? to[place] : 0;
                // Turns like the wheel of a counter: it keeps going past 9 and comes round to 0.
                end[place] = rises ? rest + Turn(digit - (int)rest) : rest - Turn((int)rest - digit);
            }
            from = start;
            to = end;
            if (AapmTheme.ReducedMotion || !IsVisible || before.Length == 0)
                BeginAnimation(ProgressProperty, null);
            else
                BeginAnimation(ProgressProperty, AapmSpringEase.Run(AapmSpring.Soft, 0, 1));
        }

        private double At(int place, double progress)
        {
            return from[place] + (to[place] - from[place]) * progress;
        }

        private static bool Grows(string before, string now)
        {
            string a = new string(before.Where(IsDigit).ToArray()).TrimStart('0');
            string b = new string(now.Where(IsDigit).ToArray()).TrimStart('0');
            return a.Length == b.Length ? string.CompareOrdinal(b, a) > 0 : b.Length > a.Length;
        }

        private static bool IsDigit(char sign)
        {
            return sign >= '0' && sign <= '9';
        }

        private static int Turn(int digit)
        {
            return (digit % 10 + 10) % 10;
        }

        /// <summary>Every digit takes the width of the widest, so nothing beside the figure moves.</summary>
        private new double Width(char sign)
        {
            return IsDigit(sign) ? "0123456789".Max(digit => Sign(digit).Width) : Sign(sign).WidthIncludingTrailingWhitespace;
        }

        private FormattedText Sign(char sign)
        {
            return new FormattedText(sign.ToString(), CultureInfo.InvariantCulture, FlowDirection.LeftToRight, new Typeface(FontFamily, FontStyle, FontWeight, FontStretch), FontSize, Foreground, VisualTreeHelper.GetDpi(this).PixelsPerDip);
        }

        private sealed class Peer : FrameworkElementAutomationPeer
        {
            internal Peer(AapmRollingNumber owner)
                : base(owner)
            {
            }

            protected override AutomationControlType GetAutomationControlTypeCore()
            {
                return AutomationControlType.Text;
            }

            protected override string GetNameCore()
            {
                return ((AapmRollingNumber)Owner).Text;
            }
        }
    }
}
