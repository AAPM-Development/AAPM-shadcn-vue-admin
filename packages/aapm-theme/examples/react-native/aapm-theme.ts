// React Native / Expo: CSS variables do not exist, so read the resolved values from @aapm/theme/js.
// Copy dist/aapm-tokens.mjs + aapm-tokens.d.ts into the app (or depend on the package) and import it.
import { useColorScheme } from 'react-native'

import type { AapmColors, AapmScheme } from '@aapm/theme/js'

import { aapm } from '@aapm/theme/js'

export function useAapmTheme(): { scheme: AapmScheme, colors: AapmColors, radius: typeof aapm.radius } {
  const scheme: AapmScheme = useColorScheme() === 'dark' ? 'dark' : 'light'
  return { scheme, colors: aapm.colors[scheme], radius: aapm.radius }
}

// Example
// const { colors, radius } = useAapmTheme()
// <Pressable style={{ backgroundColor: colors.primary, borderRadius: radius.control, minHeight: 44 }}>
//   <Text style={{ color: colors.primaryForeground, fontFamily: aapm.font.sans }}>Simpan</Text>
// </Pressable>
// Status chip: const tone = aapm.tones[scheme].green -> { bg, fg, border, dot }
// Motion (Reanimated): Easing.bezier(...aapm.motion.easing.out), duration aapm.motion.duration.base
