# AAPM for Flutter

A package without dependencies, for Flutter 3.29 and later. Copy it next to the app with `npm exec -- aapm-kit native flutter <new folder>` and depend on it by path:

```yaml
dependencies:
  aapm_theme:
    path: ../aapm_theme
```

```dart
import 'package:aapm_theme/aapm_theme.dart';

MaterialApp(theme: aapmTheme(Brightness.light), darkTheme: aapmTheme(Brightness.dark), home: const Home());

SizedBox(height: 280, child: AapmRibbon(busy: sending));
const AapmLoader();                                               // region or page
AapmLoader(kind: AapmLoaderKind.pure, mark: ink, accent: ink);    // inside a button, in the colour of its text
AapmPress(child: FilledButton(onPressed: save, child: const Text('Simpan')));
AapmMorphIcon(playing ? AapmGlyph.pause : AapmGlyph.play);
AapmRollingNumber(NumberFormat.decimalPattern('id_ID').format(stock));
AapmShake(attempts: attempts, child: const Field());              // attempts++ on every refused submit
AapmEnter(index: i, count: items.length, child: Item(items[i]));
final choice = await showAapmSheet<String>(context, label: 'Pilihan', builder: (_) => const Choices());
controller.animateWith(aapmSpringTo(AapmSpring.settle, from: controller.value, to: 1));
```

Colours are `AapmColors.of(context).primary`, `AapmColors.of(context).toneGreen.bg`. Add Inter and Outfit to the app's own `pubspec.yaml`.

- **Reduced motion**: Android's "Remove animations" is followed at once, iOS "Reduce Motion" the next time a widget is built. `MediaQuery` with `disableAnimations: true` is the in-app switch.
- **Ribbon**: the web's moving silk, coloured per corner of its mesh. The fine fibres are missing.
- Flutter 3.47 and later report `package:flutter/material.dart` as deprecated in favour of `material_ui`. It still works; three files import it.
