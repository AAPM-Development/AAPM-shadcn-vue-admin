using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Automation.Peers;
using System.Windows.Media;
using System.Windows.Media.Animation;

namespace Aapm.Theme
{
    public enum AapmLoaderKind
    {
        /// <summary>The emblem with a light on its orbit: a region or a page that waits.</summary>
        Orbit,

        /// <summary>The emblem alone, for inside a button. Bind Mark and Accent to the button's Foreground.</summary>
        Pure,
    }

    /// <summary>The AAPM mark of every wait. It stands still, but visible, when Windows does not animate.</summary>
    public sealed class AapmLoader : FrameworkElement
    {
        public static readonly DependencyProperty KindProperty = DependencyProperty.Register("Kind", typeof(AapmLoaderKind), typeof(AapmLoader), new FrameworkPropertyMetadata(AapmLoaderKind.Orbit, FrameworkPropertyMetadataOptions.AffectsMeasure | FrameworkPropertyMetadataOptions.AffectsRender));
        public static readonly DependencyProperty MarkProperty = Colour("Mark");
        public static readonly DependencyProperty AccentProperty = Colour("Accent");
        public static readonly DependencyProperty TrackProperty = Colour("Track");
        private static readonly DependencyProperty ClockProperty = DependencyProperty.Register("Clock", typeof(double), typeof(AapmLoader), new FrameworkPropertyMetadata(-1.0, FrameworkPropertyMetadataOptions.AffectsRender));
        private static readonly Dictionary<string, Geometry> Shapes = new Dictionary<string, Geometry>();

        public AapmLoader()
        {
            SetResourceReference(MarkProperty, "AapmWaitMark");
            SetResourceReference(AccentProperty, "AapmWaitAccent");
            SetResourceReference(TrackProperty, "AapmWaitTrack");
            AutomationProperties.SetName(this, "Memuat data");
            IsVisibleChanged += delegate { Sync(); };
            Loaded += delegate
            {
                SystemParameters.StaticPropertyChanged += OnSystemChanged;
                Sync();
            };
            Unloaded += delegate { SystemParameters.StaticPropertyChanged -= OnSystemChanged; };
        }

        public AapmLoaderKind Kind
        {
            get { return (AapmLoaderKind)GetValue(KindProperty); }
            set { SetValue(KindProperty, value); }
        }

        public Brush Mark
        {
            get { return (Brush)GetValue(MarkProperty); }
            set { SetValue(MarkProperty, value); }
        }

        public Brush Accent
        {
            get { return (Brush)GetValue(AccentProperty); }
            set { SetValue(AccentProperty, value); }
        }

        public Brush Track
        {
            get { return (Brush)GetValue(TrackProperty); }
            set { SetValue(TrackProperty, value); }
        }

        protected override Size MeasureOverride(Size available)
        {
            double side = Kind == AapmLoaderKind.Orbit ? 48 : 20;
            return new Size(Math.Min(side, available.Width), Math.Min(side, available.Height));
        }

        protected override AutomationPeer OnCreateAutomationPeer()
        {
            return new Peer(this);
        }

        protected override void OnRender(DrawingContext dc)
        {
            double ms = (double)GetValue(ClockProperty);
            if (Kind == AapmLoaderKind.Orbit)
                Orbit(dc, ms);
            else
                Pure(dc, ms);
        }

        private static DependencyProperty Colour(string name)
        {
            return DependencyProperty.Register(name, typeof(Brush), typeof(AapmLoader), new FrameworkPropertyMetadata(null, FrameworkPropertyMetadataOptions.AffectsRender));
        }

        private void OnSystemChanged(object sender, PropertyChangedEventArgs e)
        {
            if (e.PropertyName == "ClientAreaAnimation")
                Sync();
        }

        /// <summary>One clock in milliseconds; below zero nothing moves.</summary>
        private void Sync()
        {
            if (!IsVisible || AapmTheme.ReducedMotion)
            {
                BeginAnimation(ClockProperty, null);
                return;
            }
            TimeSpan hour = TimeSpan.FromHours(1);
            BeginAnimation(ClockProperty, new DoubleAnimation(0, hour.TotalMilliseconds, hour) { RepeatBehavior = RepeatBehavior.Forever });
        }

        /// <summary>0 at rest, 1 at the peak of the period, 0 again at the end; each way with the same easing.</summary>
        private static double Swell(double ms, double delay, double period, double peak)
        {
            double at = Math.Max(0, ms - delay) % period / period;
            KeySpline easing = WaitOrbit.Easing;
            return at < peak ? easing.GetSplineProgress(at / peak) : 1 - easing.GetSplineProgress((at - peak) / (1 - peak));
        }

        private static Geometry Shape(WaitPart part)
        {
            Geometry shape;
            if (!Shapes.TryGetValue(part.Path, out shape))
            {
                shape = Geometry.Parse(part.Path);
                shape.Freeze();
                Shapes[part.Path] = shape;
            }
            return shape;
        }

        private void Orbit(DrawingContext dc, double ms)
        {
            bool moving = ms >= 0;
            double middle = WaitOrbit.Box / 2;
            Point centre = new Point(middle, middle);
            double fit = Math.Min(ActualWidth, ActualHeight) / WaitOrbit.Box;
            dc.PushTransform(new ScaleTransform(fit, fit));
            dc.DrawEllipse(null, new Pen(Track, WaitOrbit.TrackWidth), centre, WaitOrbit.Radius, WaitOrbit.Radius);

            double start = 0;
            double length = WaitOrbit.Still;
            if (moving)
            {
                double at = ms % WaitOrbit.ArcMs / WaitOrbit.ArcMs * 2;
                int half = at < 1 ? 0 : 1;
                double k = WaitOrbit.ArcEasing.GetSplineProgress(at - half);
                start = WaitOrbit.ArcStart[half] + (WaitOrbit.ArcStart[half + 1] - WaitOrbit.ArcStart[half]) * k;
                length = WaitOrbit.ArcLength[half] + (WaitOrbit.ArcLength[half + 1] - WaitOrbit.ArcLength[half]) * k;
            }
            dc.PushTransform(new RotateTransform(moving ? ms % WaitOrbit.SpinMs / WaitOrbit.SpinMs * WaitOrbit.SpinDegrees : 0, middle, middle));
            StreamGeometry arc = new StreamGeometry();
            using (StreamGeometryContext pen = arc.Open())
            {
                pen.BeginFigure(OnOrbit(start), false, false);
                pen.ArcTo(OnOrbit(start + length), new Size(WaitOrbit.Radius, WaitOrbit.Radius), 0, length > 50, SweepDirection.Clockwise, true, false);
            }
            LinearGradientBrush light = new LinearGradientBrush(ColourOf(Mark), ColourOf(Accent), new Point(WaitOrbit.LightFrom, WaitOrbit.LightFrom), new Point(WaitOrbit.LightTo, WaitOrbit.LightTo));
            light.MappingMode = BrushMappingMode.Absolute;
            dc.DrawGeometry(null, new Pen(light, WaitOrbit.ArcWidth) { StartLineCap = PenLineCap.Round, EndLineCap = PenLineCap.Round }, arc);
            dc.Pop();

            double breath = moving ? 1 + (WaitOrbit.BreatheScale - 1) * Swell(ms, 0, WaitOrbit.BreatheMs, 0.5) : 1;
            dc.PushTransform(new ScaleTransform(breath, breath, middle, middle));
            dc.PushTransform(new MatrixTransform(WaitOrbit.EmblemScale, 0, 0, WaitOrbit.EmblemScale, WaitOrbit.EmblemX, WaitOrbit.EmblemY));
            foreach (WaitPart part in WaitOrbit.Parts)
            {
                dc.PushOpacity(moving ? Mix(part.Opacity0, part.Opacity1, Swell(ms, part.Delay, WaitOrbit.WaveMs, 0.5)) : 1);
                dc.DrawGeometry(part.Accent ? Accent : Mark, null, Shape(part));
                dc.Pop();
            }
            dc.Pop();
            dc.Pop();
            dc.Pop();
        }

        private void Pure(DrawingContext dc, double ms)
        {
            double fit = Math.Min(ActualWidth / WaitPure.Width, ActualHeight / WaitPure.Height);
            dc.PushTransform(new MatrixTransform(fit, 0, 0, fit, (ActualWidth - WaitPure.Width * fit) / 2 - WaitPure.X * fit, (ActualHeight - WaitPure.Height * fit) / 2 - WaitPure.Y * fit));
            foreach (WaitPart part in WaitPure.Parts)
            {
                bool moving = ms >= 0;
                double k = moving ? Swell(ms, part.Delay, WaitPure.Ms, WaitPure.Peak) : 0;
                double scale = moving ? Mix(part.Scale0, part.Scale1, k) : 1;
                dc.PushOpacity(moving ? Mix(part.Opacity0, part.Opacity1, k) : 1);
                dc.PushTransform(new TranslateTransform(0, moving ? Mix(part.Y0, part.Y1, k) : 0));
                dc.PushTransform(new ScaleTransform(scale, scale, part.OriginX, part.OriginY));
                dc.DrawGeometry(part.Accent ? Accent : Mark, null, Shape(part));
                dc.Pop();
                dc.Pop();
                dc.Pop();
            }
            dc.Pop();
        }

        private static Point OnOrbit(double percent)
        {
            double angle = percent / 50 * Math.PI;
            return new Point(WaitOrbit.Box / 2 + WaitOrbit.Radius * Math.Cos(angle), WaitOrbit.Box / 2 + WaitOrbit.Radius * Math.Sin(angle));
        }

        private static double Mix(double from, double to, double k)
        {
            return from + (to - from) * k;
        }

        private static Color ColourOf(Brush brush)
        {
            SolidColorBrush solid = brush as SolidColorBrush;
            return solid == null ? Colors.Gray : solid.Color;
        }

        private sealed class Peer : FrameworkElementAutomationPeer
        {
            internal Peer(AapmLoader owner)
                : base(owner)
            {
            }

            protected override AutomationControlType GetAutomationControlTypeCore()
            {
                return AutomationControlType.ProgressBar;
            }

            protected override string GetClassNameCore()
            {
                return "AapmLoader";
            }
        }
    }
}
