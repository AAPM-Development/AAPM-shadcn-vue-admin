# AAPM for React Native and Expo

Needs `react-native-reanimated` 4.1 or later (New Architecture), `react-native-worklets` and `react-native-svg`; type-checked with React Native 0.89 and Reanimated 4.9, and run on Android 15 in Expo SDK 58 (React Native 0.88, Reanimated 4.7, SVG 15.16). Import it from the package, or copy this folder with `npm exec -- aapm-kit native react-native <new folder>`. It is TypeScript source: Metro compiles it with your app, so `react-native-worklets/plugin` must be in your Babel config. `tokens.ts`, `motion.ts`, `outlines.ts` and `shape.ts` are generated.

```tsx
import { AapmEnter, AapmLoader, AapmMorphIcon, AapmPressable, AapmRibbon, AapmRollingNumber, AapmSheet, GLYPHS, useAapmTheme, useShake } from '@aapm/theme/react-native'

export function Stock({ items, stock, playing, saving, save }: Props) {
  const { colors } = useAapmTheme()
  const [open, setOpen] = useState(false)
  const [field, shake] = useShake() // shake() when the submit is refused
  const ink = colors.primaryForeground
  return (
    <>
      <AapmRibbon style={{ bottom: undefined, height: 280 }} />
      <AapmLoader />
      <AapmMorphIcon outline={playing ? GLYPHS.pause : GLYPHS.play} />
      <AapmRollingNumber text={new Intl.NumberFormat('id-ID').format(stock)} />
      <Animated.View style={field}><Field /></Animated.View>
      <AapmPressable onPress={() => save().catch(shake)} style={{ backgroundColor: colors.primary }}>
        {saving ? <AapmLoader kind="pure" mark={ink} accent={ink} /> : <Text style={{ color: ink }}>Simpan</Text>}
      </AapmPressable>
      {items.map((item, i) => <AapmEnter key={item.id} index={i} count={items.length}><Item {...item} /></AapmEnter>)}
      <AapmSheet open={open} onClose={() => setOpen(false)} label="Pilihan"><Choices /></AapmSheet>
    </>
  )
}
```

`SPRING`, `DURATION` and `EASING` go straight into Reanimated: `withSpring(target, SPRING.settle)`.

Load Inter and Outfit yourself (`expo-font` or linked assets); `FONT` holds their names.

- **Reduced motion** follows the phone's setting while the app runs. The kit shows its own short fade instead of travel.
- **Morph** is the web's own `shape.ts`: planned once in JavaScript, drawn on the UI thread.
- **Ribbon** is a still picture of the web's shader, light and dark. React Native has no shader without Skia or OpenGL, so it does not drift and has no busy state.
- **Sheet** is dragged through React Native's own touch system, so it needs no gesture library; the pull itself runs on the JavaScript thread, the spring on the UI thread.
