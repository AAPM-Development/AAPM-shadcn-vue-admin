using System;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Markup;
using System.Windows.Media;
using System.Windows.Media.Animation;

namespace Aapm.Theme
{
    /// <summary>
    /// A panel that rises from the bottom edge on the sheet spring. Put it last in the Grid it should cover. Escape and a
    /// click beside it set IsOpen to False. A desktop has no drag to follow, so it opens and closes on its own.
    /// </summary>
    [ContentProperty("Body")]
    public sealed class AapmSheet : Grid
    {
        public static readonly DependencyProperty IsOpenProperty = DependencyProperty.Register("IsOpen", typeof(bool), typeof(AapmSheet), new FrameworkPropertyMetadata(false, FrameworkPropertyMetadataOptions.BindsTwoWayByDefault, OnIsOpen));

        private readonly Border shade = new Border { Background = Brushes.Black, Opacity = 0 };
        private readonly Border panel = new Border { VerticalAlignment = VerticalAlignment.Bottom, MaxWidth = 640 };
        private readonly TranslateTransform place = new TranslateTransform();
        private IInputElement before;

        public AapmSheet()
        {
            Visibility = Visibility.Collapsed;
            KeyboardNavigation.SetTabNavigation(this, KeyboardNavigationMode.Cycle);
            panel.SetResourceReference(Border.BackgroundProperty, "AapmPopover");
            panel.CornerRadius = new CornerRadius(AapmRadius.Shell.TopLeft, AapmRadius.Shell.TopLeft, 0, 0);
            // The surface goes on below the edge, so the overshoot of the spring never shows a gap.
            panel.Margin = new Thickness(0, 0, 0, -AapmSpace.Unit);
            panel.Padding = new Thickness(AapmSpace.Unit * 4, AapmSpace.Unit * 4, AapmSpace.Unit * 4, AapmSpace.Unit * 5);
            panel.RenderTransform = place;
            panel.Focusable = true;
            panel.FocusVisualStyle = null;
            shade.MouseLeftButtonDown += delegate { SetCurrentValue(IsOpenProperty, false); };
            ClipToBounds = true;
            Children.Add(shade);
            Children.Add(panel);
        }

        public bool IsOpen
        {
            get { return (bool)GetValue(IsOpenProperty); }
            set { SetValue(IsOpenProperty, value); }
        }

        public UIElement Body
        {
            get { return panel.Child; }
            set { panel.Child = value; }
        }

        protected override void OnKeyDown(KeyEventArgs e)
        {
            base.OnKeyDown(e);
            if (e.Key != Key.Escape || e.Handled)
                return;
            e.Handled = true;
            SetCurrentValue(IsOpenProperty, false);
        }

        private static void OnIsOpen(DependencyObject target, DependencyPropertyChangedEventArgs e)
        {
            AapmSheet sheet = (AapmSheet)target;
            if ((bool)e.NewValue)
                sheet.Open();
            else
                sheet.Close();
        }

        private void Open()
        {
            bool resting = Visibility != Visibility.Visible;
            Visibility = Visibility.Visible;
            UpdateLayout();
            if (resting)
            {
                before = Keyboard.FocusedElement;
                place.BeginAnimation(TranslateTransform.YProperty, null);
                place.Y = AapmTheme.ReducedMotion ? 0 : panel.ActualHeight;
                panel.BeginAnimation(OpacityProperty, null);
                panel.Opacity = AapmTheme.ReducedMotion ? 0 : 1;
            }
            Move(0, 1, null);
            panel.Focus();
        }

        private void Close()
        {
            Move(panel.ActualHeight, 0, delegate
            {
                if (!IsOpen)
                    Visibility = Visibility.Collapsed;
            });
            if (before != null)
                before.Focus();
        }

        private void Move(double y, double shown, EventHandler done)
        {
            Duration time = new Duration(TimeSpan.FromMilliseconds(AapmDuration.Reduced));
            if (AapmTheme.ReducedMotion)
            {
                panel.BeginAnimation(OpacityProperty, new DoubleAnimation(shown, time));
            }
            else
            {
                DoubleAnimation move = AapmSpringEase.Run(AapmSpring.Sheet, null, y);
                time = move.Duration;
                place.BeginAnimation(TranslateTransform.YProperty, move);
            }
            DoubleAnimation fade = new DoubleAnimation(shown * 0.4, time);
            if (done != null)
                fade.Completed += done;
            shade.BeginAnimation(OpacityProperty, fade);
        }
    }
}
