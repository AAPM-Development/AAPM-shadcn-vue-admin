# AAPM for WPF

Plain C# 5 without packages, for .NET Framework 4.6.2 and later and for today's .NET. Checked with .NET Framework 4.8. Copy this folder into the project with `npm exec -- aapm-kit native wpf <new folder>`. `AapmTokens.cs`, `AapmMotion.cs` and `AapmOutlines.cs` are generated.

```xml
<!-- App.xaml, xmlns:a="clr-namespace:Aapm.Theme" -->
<ResourceDictionary.MergedDictionaries>
  <a:AapmTheme Dark="False" />
</ResourceDictionary.MergedDictionaries>
```

```xml
<Grid Background="{DynamicResource AapmAuthGround}">
  <a:AapmRibbon Height="280" VerticalAlignment="Top" />
  <a:AapmLoader />
  <Button a:AapmFeedback.Press="True" Background="{DynamicResource AapmPrimary}">
    <a:AapmLoader Kind="Pure" Mark="{DynamicResource AapmPrimaryForeground}" Accent="{DynamicResource AapmPrimaryForeground}" />
  </Button>
  <a:AapmMorphIcon Outline="{x:Static a:AapmGlyph.Play}" />
  <a:AapmRollingNumber Text="{Binding Stock, StringFormat=N0, ConverterCulture=id-ID}" />
  <a:AapmSheet IsOpen="{Binding Choosing}"><StackPanel /></a:AapmSheet>
</Grid>
```

```csharp
AapmFeedback.Shake(field);               // the submit was refused
AapmFeedback.EnterChildren(panel);       // a short list that was just opened
element.BeginAnimation(OpacityProperty, AapmSpringEase.Run(AapmSpring.Settle, null, 1));
```

Setting `Dark` on the `AapmTheme` changes every `DynamicResource` at once; give the ribbon its own `Dark`. Without the AAPM fonts Windows shows Segoe UI.

- **Reduced motion** follows "Animation effects" in the Windows settings (`SystemParameters.ClientAreaAnimation`).
- **Springs** are not physical here: WPF has none. The solved curve is sampled within 0.3% and played as an easing, so an interrupted animation starts again from rest and does not carry its speed over.
- **Ribbon** is the web's shader worked out once in code. It stands still and has no busy state: WPF runs only pixel shaders that were compiled beforehand, and none for a moving mesh.
- **Sheet** opens on the sheet spring and closes with Escape or a click beside it. There is no drag.
