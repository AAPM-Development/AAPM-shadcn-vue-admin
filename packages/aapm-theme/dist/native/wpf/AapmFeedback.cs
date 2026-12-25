using System;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Data;
using System.Windows.Media;
using System.Windows.Media.Animation;

namespace Aapm.Theme
{
    /// <summary>Words that answer an action. Without system animations each becomes a short fade, never nothing.</summary>
    public static class AapmFeedback
    {
        /// <summary>a:AapmFeedback.Press="True" on a button: it gives 2% while it is held.</summary>
        public static readonly DependencyProperty PressProperty = DependencyProperty.RegisterAttached("Press", typeof(bool), typeof(AapmFeedback), new PropertyMetadata(false, OnPressSet));

        private static readonly DependencyProperty HeldProperty = DependencyProperty.RegisterAttached("Held", typeof(bool), typeof(AapmFeedback), new PropertyMetadata(false, OnHeld));

        public static bool GetPress(ButtonBase button)
        {
            return (bool)button.GetValue(PressProperty);
        }

        public static void SetPress(ButtonBase button, bool value)
        {
            button.SetValue(PressProperty, value);
        }

        /// <summary>Rises into place, item after item. For a short list that was just opened, not after a filter.</summary>
        public static void Enter(UIElement element, int index, int count)
        {
            bool reduced = AapmTheme.ReducedMotion;
            double wait = reduced ? 0 : AapmStagger.Delay(index, count);
            double end = wait + (reduced ? AapmDuration.Reduced : AapmDuration.Enter);
            KeySpline easing = reduced ? new KeySpline() : AapmEasing.Out;
            element.BeginAnimation(UIElement.OpacityProperty, Travel(0, 1, wait, end, easing));
            if (!reduced)
                Layer<TranslateTransform>(element).BeginAnimation(TranslateTransform.YProperty, Travel(Feel.EnterRise, 0, wait, end, easing));
        }

        /// <summary>Enter for every child of a panel.</summary>
        public static void EnterChildren(Panel panel)
        {
            for (int i = 0; i < panel.Children.Count; i++)
                Enter(panel.Children[i], i, panel.Children.Count);
        }

        /// <summary>Refused: the field that is wrong shakes once. Pass the panel that holds its label and message too.</summary>
        public static void Shake(UIElement field)
        {
            if (AapmTheme.ReducedMotion)
            {
                field.BeginAnimation(UIElement.OpacityProperty, Travel(0.4, 1, 0, AapmDuration.Reduced, new KeySpline()));
                return;
            }
            DoubleAnimationUsingKeyFrames shake = new DoubleAnimationUsingKeyFrames { FillBehavior = FillBehavior.Stop };
            int last = Feel.ShakeSwings.Length - 1;
            for (int i = 0; i <= last; i++)
                shake.KeyFrames.Add(new SplineDoubleKeyFrame(Feel.ShakeSwings[i] * Feel.ShakeAmplitude, At(Feel.ShakeMs * i / (double)last), Feel.ShakeEasing));
            Layer<TranslateTransform>(field).BeginAnimation(TranslateTransform.XProperty, shake);
        }

        private static void OnPressSet(DependencyObject target, DependencyPropertyChangedEventArgs e)
        {
            if ((bool)e.NewValue)
                BindingOperations.SetBinding(target, HeldProperty, new Binding("IsPressed") { RelativeSource = RelativeSource.Self });
            else
                BindingOperations.ClearBinding(target, HeldProperty);
        }

        private static void OnHeld(DependencyObject target, DependencyPropertyChangedEventArgs e)
        {
            UIElement button = (UIElement)target;
            bool held = (bool)e.NewValue;
            if (AapmTheme.ReducedMotion)
            {
                button.BeginAnimation(UIElement.OpacityProperty, new DoubleAnimation(held ? 0.8 : 1, TimeSpan.FromMilliseconds(AapmDuration.Reduced)));
                return;
            }
            ScaleTransform scale = Layer<ScaleTransform>(button);
            FrameworkElement box = (FrameworkElement)button;
            scale.CenterX = box.ActualWidth / 2;
            scale.CenterY = box.ActualHeight / 2;
            Timeline move;
            if (held)
            {
                DoubleAnimationUsingKeyFrames down = new DoubleAnimationUsingKeyFrames();
                down.KeyFrames.Add(new SplineDoubleKeyFrame(Feel.PressScale, At(AapmDuration.Press), AapmEasing.Out));
                move = down;
            }
            else
            {
                move = AapmSpringEase.Run(AapmSpring.Snap, null, 1);
            }
            scale.BeginAnimation(ScaleTransform.ScaleXProperty, (AnimationTimeline)move);
            scale.BeginAnimation(ScaleTransform.ScaleYProperty, (AnimationTimeline)move);
        }

        /// <summary>Holds the first value until the wait is over; at the end the element has its own value again.</summary>
        private static DoubleAnimationUsingKeyFrames Travel(double from, double to, double wait, double end, KeySpline easing)
        {
            DoubleAnimationUsingKeyFrames travel = new DoubleAnimationUsingKeyFrames { FillBehavior = FillBehavior.Stop };
            travel.KeyFrames.Add(new DiscreteDoubleKeyFrame(from, At(0)));
            travel.KeyFrames.Add(new DiscreteDoubleKeyFrame(from, At(wait)));
            travel.KeyFrames.Add(new SplineDoubleKeyFrame(to, At(end), easing));
            return travel;
        }

        private static KeyTime At(double ms)
        {
            return KeyTime.FromTimeSpan(TimeSpan.FromMilliseconds(ms));
        }

        /// <summary>The element's own transform of this type; a transform the page already set is kept.</summary>
        private static T Layer<T>(UIElement element) where T : Transform, new()
        {
            TransformGroup group = element.RenderTransform as TransformGroup;
            if (group == null || group.IsFrozen)
            {
                group = new TransformGroup();
                if (element.RenderTransform != null)
                    group.Children.Add(element.RenderTransform);
                element.RenderTransform = group;
            }
            foreach (Transform child in group.Children)
            {
                T layer = child as T;
                if (layer != null && !layer.IsFrozen)
                    return layer;
            }
            T added = new T();
            group.Children.Add(added);
            return added;
        }
    }
}
