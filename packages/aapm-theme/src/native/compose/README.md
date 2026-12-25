# AAPM for Jetpack Compose

Copy this folder into the app module (package `id.co.aapm.theme`) with `npm exec -- aapm-kit native compose <new folder>`. It needs Material 3 and `compileSdk` 33 or later; checked with the Compose BOM 2025.12.01 and Kotlin 2.3. `AapmTokens.kt`, `AapmMotion.kt` and `AapmOutlines.kt` are generated.

```kotlin
AapmTheme(sans = Inter, display = Outfit) {
  AapmRibbon(Modifier.fillMaxWidth().height(280.dp), busy = sending)
  AapmLoader()                                                   // region or page
  AapmLoader(kind = AapmLoaderKind.Pure, mark = LocalContentColor.current, accent = LocalContentColor.current)
  AapmMorphIcon(if (playing) AapmGlyph.pause else AapmGlyph.play)
  AapmRollingNumber(text = NumberFormat.getInstance(Locale("id", "ID")).format(stock))
  AapmSheet(open, onClose = { open = false }, label = "Pilihan") { Choices() }
}

val source = remember { MutableInteractionSource() }
Button(onClick = save, interactionSource = source, modifier = Modifier.aapmPress(source)) { Text("Simpan") }
Column(Modifier.aapmShake(attempts)) { Field() }                 // attempts++ on every refused submit
items.forEachIndexed { i, item -> Row(Modifier.aapmEnter(i, items.size)) { Item(item) } }
offset.animateTo(target, AapmSpring.settle())
```

Colours are `AapmTheme.colors.primary`, `AapmTheme.colors.tones.green.bg`. Fonts are yours to add as resources (`FontFamily(Font(R.font.inter))`).

- **Reduced motion** follows "Remove animations" (animator duration scale 0) while the app runs. `AapmTheme(reducedMotion = true)` is the in-app switch.
- **Ribbon**: the web's shader on Android 13 and later; the same moving silk without its fine fibres on Android 10 to 12; the plain ground below that.
- **Springs**: Compose takes a damping ratio, so `damping / (2 * sqrt(stiffness * mass))` is written here; the curve is the web's.
