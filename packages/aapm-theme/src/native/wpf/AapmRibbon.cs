using System;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Media.Media3D;

namespace Aapm.Theme
{
    /// <summary>
    /// The AAPM ribbon behind a sign-in card, standing still. The silk is the web's shader (ribbon.ts) worked out once in
    /// code and laid over the web's shape, so it is sharp at any size and costs nothing afterwards. WPF only runs pixel
    /// shaders that were compiled beforehand and has none for a moving mesh, so it does not drift or answer a wait.
    /// </summary>
    public sealed class AapmRibbon : Decorator
    {
        public static readonly DependencyProperty DarkProperty = DependencyProperty.Register("Dark", typeof(bool), typeof(AapmRibbon), new FrameworkPropertyMetadata(false, OnDark));

        private const int Long = 150;
        private const int Wide = 24;
        private const int SilkLong = 1200;
        private const int SilkWide = 480;
        // The moment the web shows when it may not move.
        private const double Clock = 6;

        private static readonly BitmapSource[] Silk = new BitmapSource[2];

        private readonly GeometryModel3D model = new GeometryModel3D();
        private readonly OrthographicCamera camera = new OrthographicCamera { LookDirection = new Vector3D(0, 0, -1), UpDirection = new Vector3D(0, 1, 0) };

        public AapmRibbon()
        {
            IsHitTestVisible = false;
            Model3DGroup scene = new Model3DGroup();
            scene.Children.Add(new AmbientLight(Colors.White));
            scene.Children.Add(model);
            Viewport3D view = new Viewport3D { Camera = camera, ClipToBounds = true };
            view.Children.Add(new ModelVisual3D { Content = scene });
            Child = view;
            Dye();
            SizeChanged += delegate { Weave(); };
        }

        public bool Dark
        {
            get { return (bool)GetValue(DarkProperty); }
            set { SetValue(DarkProperty, value); }
        }

        private static void OnDark(DependencyObject target, DependencyPropertyChangedEventArgs e)
        {
            ((AapmRibbon)target).Dye();
        }

        private void Dye()
        {
            int scheme = Dark ? 1 : 0;
            if (Silk[scheme] == null)
                Silk[scheme] = Paint(Dark);
            ImageBrush brush = new ImageBrush(Silk[scheme]) { ViewportUnits = BrushMappingMode.Absolute };
            Material material = new DiffuseMaterial(brush);
            model.Material = material;
            model.BackMaterial = material;
        }

        /// <summary>The web's vertex shader at rest, in pixels with the origin in the middle.</summary>
        private void Weave()
        {
            double aspect = ActualWidth / Math.Max(1, ActualHeight);
            double w = Math.Max(aspect, 1.5);
            double broad = 0.72 + 0.28 * Smooth(0.5, 1.6, aspect);
            MeshGeometry3D mesh = new MeshGeometry3D();
            for (int i = 0; i <= Long; i++)
            {
                double u = i / (double)Long;
                Point at = Path(u, w);
                Vector along = Path(u + 0.004, w) - Path(u - 0.004, w);
                along.Normalize();
                Vector across = new Vector(-along.Y, along.X);
                double half = (0.50 + 0.16 * Math.Sin(u * 3.6 + 0.7 + Clock * 0.15)) * broad;
                for (int j = 0; j <= Wide; j++)
                {
                    double v = j / (double)Wide * 2 - 1;
                    double turn = Turn(u, v);
                    Point p = at + across * (v * half * Math.Cos(turn) + 0.035 * Math.Sin(v * 2.6 + u * 7 + Clock * 0.4)) + along * (v * half * 0.32 * Math.Sin(turn));
                    mesh.Positions.Add(new Point3D(p.X / w * ActualWidth / 2, p.Y * ActualHeight / 2, 0));
                    mesh.TextureCoordinates.Add(new Point(u, (v + 1) / 2));
                    if (i == Long || j == Wide)
                        continue;
                    int a = i * (Wide + 1) + j;
                    int b = a + Wide + 1;
                    foreach (int corner in new[] { a, b, a + 1, a + 1, b, b + 1 })
                        mesh.TriangleIndices.Add(corner);
                }
            }
            model.Geometry = mesh;
            camera.Width = ActualWidth;
            camera.Position = new Point3D(0, 0, 1);
        }

        private static Point Path(double u, double w)
        {
            double k = 1 - u;
            double x = -1.3 * k * k * k - 0.45 * 3 * k * k * u + 0.2 * 3 * k * u * u + 1.35 * u * u * u;
            double y = -0.62 * k * k * k - 1.5 * 3 * k * k * u + 1.35 * 3 * k * u * u + 0.5 * u * u * u;
            return new Point(x * w, y + 0.05 * Math.Sin(u * 5 + Clock * 0.32));
        }

        private static double Turn(double u, double v)
        {
            return -0.75 + 3.5 * u + 0.34 * Math.Sin(u * 4.2 - Clock * 0.26) + 0.3 * v * Math.Sin(u * 3.4 + Clock * 0.19);
        }

        /// <summary>The web's fragment shader, one pixel of the silk at a time.</summary>
        private static BitmapSource Paint(bool dark)
        {
            byte[] pixels = new byte[SilkLong * SilkWide * 4];
            Vector3D night = new Vector3D(0.62, 0.74, 0.66);
            int at = 0;
            for (int row = 0; row < SilkWide; row++)
            {
                double v = (row + 0.5) / SilkWide * 2 - 1;
                double alpha = Smooth(-1, -0.35, v) * Smooth(1, 0.965, v) * (dark ? 0.82 : 0.96);
                for (int column = 0; column < SilkLong; column++)
                {
                    double u = (column + 0.5) / SilkLong;
                    double turn = Turn(u, v);
                    double fibre = Noise(v * 26 + u * 3, u * 2.2) * 0.6 + Noise(v * 95 + u * 6, u * 4) * 0.4;
                    Vector3D c = Brand(v * 0.5 + 0.5 + 0.13 * Math.Sin(u * 5.2 + Clock * 0.21) - 0.06 + (fibre - 0.5) * 0.10);
                    c *= 0.8 + 0.2 * Smooth(-0.35, 0.45, Math.Abs(Math.Cos(turn + v * 0.55)));
                    c = Mix(c, new Vector3D(1, 1, 1), Math.Pow(Math.Max(0, Math.Cos(turn - 0.55 + v * 0.8)), 18) * 0.34);
                    double grain = (fibre - 0.5) * 0.07 + (Hash(column, row) - 0.5) * 0.035;
                    c += new Vector3D(grain, grain, grain);
                    if (dark)
                        c = new Vector3D(c.X * night.X, c.Y * night.Y, c.Z * night.Z);
                    pixels[at++] = Level(c.Z);
                    pixels[at++] = Level(c.Y);
                    pixels[at++] = Level(c.X);
                    pixels[at++] = Level(alpha);
                }
            }
            BitmapSource silk = BitmapSource.Create(SilkLong, SilkWide, 96, 96, PixelFormats.Bgra32, null, pixels, SilkLong * 4);
            silk.Freeze();
            return silk;
        }

        private static Vector3D Brand(double s)
        {
            Vector3D c = Mix(new Vector3D(0.80, 0.94, 0.82), new Vector3D(0.36, 0.73, 0.42), Smooth(0.02, 0.3, s));
            c = Mix(c, new Vector3D(0.12, 0.46, 0.22), Smooth(0.28, 0.52, s));
            c = Mix(c, new Vector3D(0.62, 0.80, 0.36), Smooth(0.55, 0.74, s));
            c = Mix(c, new Vector3D(0.98, 0.79, 0.36), Smooth(0.72, 0.87, s));
            return Mix(c, new Vector3D(0.93, 0.52, 0.27), Smooth(0.88, 1.02, s));
        }

        private static double Noise(double x, double y)
        {
            double i = Math.Floor(x), j = Math.Floor(y);
            double a = x - i, b = y - j;
            a = a * a * (3 - 2 * a);
            b = b * b * (3 - 2 * b);
            double top = Hash(i, j) + (Hash(i + 1, j) - Hash(i, j)) * a;
            double bottom = Hash(i, j + 1) + (Hash(i + 1, j + 1) - Hash(i, j + 1)) * a;
            return top + (bottom - top) * b;
        }

        private static double Hash(double x, double y)
        {
            double a = Fract(x * 0.1031), b = Fract(y * 0.1031), c = a;
            double d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
            return Fract((a + b + 2 * d) * (c + d));
        }

        private static double Fract(double x)
        {
            return x - Math.Floor(x);
        }

        private static double Smooth(double from, double to, double x)
        {
            double t = Math.Max(0, Math.Min(1, (x - from) / (to - from)));
            return t * t * (3 - 2 * t);
        }

        private static Vector3D Mix(Vector3D from, Vector3D to, double k)
        {
            return from + (to - from) * k;
        }

        private static byte Level(double share)
        {
            return (byte)Math.Round(Math.Max(0, Math.Min(1, share)) * 255);
        }
    }
}
