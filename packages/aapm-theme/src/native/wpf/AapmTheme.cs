using System.Collections.Generic;
using System.Windows;
using System.Windows.Media;

namespace Aapm.Theme
{
    /// <summary>
    /// The AAPM colours as resources, for App.xaml: &lt;a:AapmTheme Dark="False" /&gt; inside MergedDictionaries. Every
    /// colour is a brush (AapmPrimary, AapmCard, AapmToneGreenBg) and a Color (AapmPrimaryColor). Read them with
    /// DynamicResource; setting Dark then changes the whole application at once.
    /// </summary>
    public sealed class AapmTheme : ResourceDictionary
    {
        private bool dark;

        public AapmTheme()
        {
            this["AapmSans"] = AapmType.Sans;
            this["AapmDisplay"] = AapmType.Display;
            this["AapmRadiusControl"] = AapmRadius.Control;
            this["AapmRadiusCard"] = AapmRadius.Card;
            this["AapmRadiusShell"] = AapmRadius.Shell;
            Fill();
        }

        public bool Dark
        {
            get { return dark; }
            set
            {
                if (dark == value)
                    return;
                dark = value;
                Fill();
            }
        }

        /// <summary>True when Windows is told not to animate (Settings, Accessibility, Visual effects).</summary>
        public static bool ReducedMotion
        {
            get { return !SystemParameters.ClientAreaAnimation; }
        }

        private void Fill()
        {
            foreach (KeyValuePair<string, uint> entry in dark ? AapmPalette.Dark : AapmPalette.Light)
            {
                uint v = entry.Value;
                Color color = Color.FromArgb((byte)(v >> 24), (byte)(v >> 16), (byte)(v >> 8), (byte)v);
                SolidColorBrush brush = new SolidColorBrush(color);
                brush.Freeze();
                this[entry.Key] = brush;
                this[entry.Key + "Color"] = color;
            }
        }
    }
}
