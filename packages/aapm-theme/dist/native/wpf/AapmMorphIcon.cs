using System;
using System.Collections.Generic;
using System.Linq;
using System.Windows;
using System.Windows.Media;

namespace Aapm.Theme
{
    /// <summary>
    /// An icon that turns into the next one: play to pause, menu to close, copy to check. Changing Outline half way starts
    /// from the shape on screen. Name the control it sits in, not the icon.
    /// </summary>
    public sealed class AapmMorphIcon : FrameworkElement
    {
        public static readonly DependencyProperty OutlineProperty = DependencyProperty.Register("Outline", typeof(AapmOutline), typeof(AapmMorphIcon), new FrameworkPropertyMetadata(null, FrameworkPropertyMetadataOptions.AffectsRender, OnOutline));
        public static readonly DependencyProperty ForegroundProperty = System.Windows.Documents.TextElement.ForegroundProperty.AddOwner(typeof(AapmMorphIcon), new FrameworkPropertyMetadata(Brushes.Black, FrameworkPropertyMetadataOptions.Inherits | FrameworkPropertyMetadataOptions.AffectsRender));
        private static readonly DependencyProperty ProgressProperty = DependencyProperty.Register("Progress", typeof(double), typeof(AapmMorphIcon), new FrameworkPropertyMetadata(1.0, FrameworkPropertyMetadataOptions.AffectsRender));

        private Morph morph;

        public AapmMorphIcon()
        {
            Spring = AapmSpring.Settle;
        }

        public AapmOutline Outline
        {
            get { return (AapmOutline)GetValue(OutlineProperty); }
            set { SetValue(OutlineProperty, value); }
        }

        public Brush Foreground
        {
            get { return (Brush)GetValue(ForegroundProperty); }
            set { SetValue(ForegroundProperty, value); }
        }

        public AapmSpring Spring { get; set; }

        protected override Size MeasureOverride(Size available)
        {
            return new Size(Math.Min(24, available.Width), Math.Min(24, available.Height));
        }

        protected override void OnRender(DrawingContext dc)
        {
            if (Outline == null)
                return;
            double fit = Math.Min(ActualWidth, ActualHeight) / 24;
            dc.PushTransform(new ScaleTransform(fit, fit));
            Pen pen = new Pen(Foreground, 2) { StartLineCap = PenLineCap.Round, EndLineCap = PenLineCap.Round, LineJoin = PenLineJoin.Round };
            dc.DrawGeometry(Outline.Solid ? Foreground : null, Outline.Solid ? null : pen, morph == null ? Outline.Shape : morph.At((double)GetValue(ProgressProperty)));
            dc.Pop();
        }

        private static void OnOutline(DependencyObject target, DependencyPropertyChangedEventArgs e)
        {
            AapmMorphIcon icon = (AapmMorphIcon)target;
            AapmOutline from = (AapmOutline)e.OldValue;
            AapmOutline to = (AapmOutline)e.NewValue;
            Morph running = icon.morph;
            icon.morph = null;
            if (from == null || to == null || AapmTheme.ReducedMotion || !icon.IsVisible)
                return;
            Morph next = new Morph(running == null ? from.Shape : running.At((double)icon.GetValue(ProgressProperty)), to.Shape);
            icon.morph = next;
            System.Windows.Media.Animation.DoubleAnimation run = AapmSpringEase.Run(icon.Spring, 0, 1);
            run.Completed += delegate
            {
                if (icon.morph != next)
                    return;
                icon.morph = null;
                icon.InvalidateVisual();
            };
            icon.BeginAnimation(ProgressProperty, run);
        }
    }

    /// <summary>
    /// The web's words/shape.ts: equal points on both outlines, the target's start and direction chosen so each point
    /// travels least, and rotation, size and position on their own tracks so a turning shape does not shrink on the way.
    /// </summary>
    internal sealed class Morph
    {
        private const int Points = 96;
        private readonly List<Track> tracks = new List<Track>();

        internal Morph(Geometry from, Geometry to)
        {
            List<Contour> a = Contours(from);
            List<Contour> b = Contours(to);
            bool flip = a.Count > b.Count;
            List<Contour> few = flip ? b : a;
            List<Contour> free = flip ? a : b;
            if (few.Count == 0)
                return;
            foreach (Contour x in few)
            {
                Contour near = free.OrderBy(y => (y.Centre - x.Centre).Length).First();
                free.Remove(near);
                tracks.Add(flip ? new Track(near, x) : new Track(x, near));
            }
            // An outline without a partner grows out of, or folds into, the nearest point of the others.
            foreach (Contour y in free)
            {
                Point spot = few.SelectMany(x => x.Spots).OrderBy(p => (p - y.Centre).Length).First();
                Contour dot = new Contour(new List<Point> { spot, spot }, y.Closed);
                tracks.Add(flip ? new Track(y, dot) : new Track(dot, y));
            }
        }

        internal Geometry At(double t)
        {
            StreamGeometry shape = new StreamGeometry();
            using (StreamGeometryContext pen = shape.Open())
            {
                foreach (Track track in tracks)
                    track.Draw(pen, t);
            }
            return shape;
        }

        private static List<Contour> Contours(Geometry shape)
        {
            List<Contour> all = new List<Contour>();
            foreach (PathFigure figure in shape.GetFlattenedPathGeometry(0.005, ToleranceType.Absolute).Figures)
            {
                List<Point> line = new List<Point> { figure.StartPoint };
                foreach (PathSegment segment in figure.Segments)
                {
                    PolyLineSegment many = segment as PolyLineSegment;
                    if (many != null)
                        line.AddRange(many.Points);
                    else
                        line.Add(((LineSegment)segment).Point);
                }
                if (figure.IsClosed && line[line.Count - 1] != line[0])
                    line.Add(line[0]);
                if (line.Count > 1)
                    all.Add(new Contour(line, figure.IsClosed));
            }
            return all;
        }

        /// <summary>
        /// Ring ends one step before its start, for a closed outline; Line runs from end to end. Spots are a few points of
        /// whichever fits, to see which outlines are near each other.
        /// </summary>
        private sealed class Contour
        {
            internal readonly Point[] Ring;
            internal readonly Point[] Line;
            internal readonly Point[] Spots;
            internal readonly bool Closed;
            internal readonly Point Centre;

            internal Contour(List<Point> line, bool closed)
            {
                Ring = Sample(line, Points, true);
                Line = Sample(line, Points, false);
                Spots = Sample(line, 24, closed);
                Closed = closed;
                Centre = Middle(Spots);
            }

            private static Point[] Sample(List<Point> line, int count, bool closed)
            {
                double[] lengths = new double[line.Count];
                for (int i = 1; i < line.Count; i++)
                    lengths[i] = lengths[i - 1] + (line[i] - line[i - 1]).Length;
                Point[] points = new Point[count];
                int at = 1;
                for (int i = 0; i < count; i++)
                {
                    double target = lengths[line.Count - 1] * i / (closed ? count : count - 1);
                    while (at < line.Count - 1 && lengths[at] < target)
                        at++;
                    double span = lengths[at] - lengths[at - 1];
                    points[i] = line[at - 1] + (line[at] - line[at - 1]) * (span == 0 ? 0 : (target - lengths[at - 1]) / span);
                }
                return points;
            }
        }

        private static Point Middle(Point[] points)
        {
            return new Point(points.Average(p => p.X), points.Average(p => p.Y));
        }

        private sealed class Track
        {
            private readonly bool closed;
            private readonly Point fromCentre, toCentre;
            private readonly double fromSize, toSize, angle;
            private readonly Vector[] from, to;

            internal Track(Contour a, Contour b)
            {
                closed = a.Closed && b.Closed;
                Point[] start = closed ? a.Ring : a.Line;
                Point[] end = closed ? b.Ring : b.Line;
                fromCentre = Middle(start);
                toCentre = Middle(end);
                fromSize = Spread(start, fromCentre);
                toSize = Spread(end, toCentre);
                Point[] target = Align(start, end);
                double dot, cross;
                Turn(start, target, 0, out dot, out cross);
                // One side is a dot: nothing to rotate.
                angle = fromSize < 1e-3 || toSize < 1e-3 ? 0 : Math.Atan2(cross, dot);
                from = start.Select(p => (p - fromCentre) / OrOne(fromSize)).ToArray();
                to = target.Select(p => Rotate((p - toCentre) / OrOne(toSize), -angle)).ToArray();
            }

            internal void Draw(StreamGeometryContext pen, double t)
            {
                double size = fromSize + (toSize - fromSize) * t;
                Point centre = fromCentre + (toCentre - fromCentre) * t;
                Point[] points = new Point[from.Length];
                for (int i = 0; i < points.Length; i++)
                    points[i] = centre + Rotate((from[i] + (to[i] - from[i]) * t) * size, angle * t);
                pen.BeginFigure(points[0], true, closed);
                pen.PolyLineTo(points, true, true);
            }

            /// <summary>Rounding leaves a dot a tiny size; dividing by that would throw it off its place.</summary>
            private static double OrOne(double size)
            {
                return size < 1e-3 ? 1 : size;
            }

            private static double Spread(Point[] points, Point centre)
            {
                return Math.Sqrt(points.Average(p => (p - centre).LengthSquared));
            }

            private static Vector Rotate(Vector v, double angle)
            {
                return new Vector(v.X * Math.Cos(angle) - v.Y * Math.Sin(angle), v.X * Math.Sin(angle) + v.Y * Math.Cos(angle));
            }

            private void Turn(Point[] a, Point[] b, int shift, out double dot, out double cross)
            {
                dot = 0;
                cross = 0;
                for (int i = 0; i < a.Length; i++)
                {
                    Vector p = a[i] - fromCentre;
                    Vector q = b[(i + shift) % b.Length] - toCentre;
                    dot += p * q;
                    cross += Vector.CrossProduct(p, q);
                }
            }

            /// <summary>A turn costs a little, so a circle does not spin into a square, while a bar that stands up really rotates.</summary>
            private Point[] Align(Point[] a, Point[] b)
            {
                double area = OrOne(fromSize) * OrOne(toSize) * a.Length;
                Point[] best = b;
                int bestShift = 0;
                double least = double.MaxValue;
                foreach (Point[] list in new[] { b, b.Reverse().ToArray() })
                {
                    for (int shift = 0; shift < (closed ? b.Length : 1); shift++)
                    {
                        double dot, cross;
                        Turn(a, list, shift, out dot, out cross);
                        double turned = Math.Atan2(cross, dot) / Math.PI;
                        double cost = 2 - 2 * Math.Sqrt(dot * dot + cross * cross) / area + 0.15 * turned * turned;
                        if (cost < least - 1e-9)
                        {
                            best = list;
                            bestShift = shift;
                            least = cost;
                        }
                    }
                }
                return b.Select((p, i) => best[(i + bestShift) % b.Length]).ToArray();
            }
        }
    }
}
