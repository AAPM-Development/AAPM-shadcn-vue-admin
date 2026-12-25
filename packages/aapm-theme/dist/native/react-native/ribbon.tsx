import type { StyleProp, ViewStyle } from 'react-native'

import { Image, StyleSheet, View } from 'react-native'

import { useAapmTheme } from './theme'

// Metro finds pictures by `require`.
// eslint-disable-next-line ts/no-require-imports
const PICTURES = { light: require('./ribbon-light.webp'), dark: require('./ribbon-dark.webp') }

const styles = StyleSheet.create({ picture: { width: '100%', height: '100%' } })

/**
 * The AAPM ribbon behind a sign-in card, as a picture: the web's shader at rest. React Native has no shader of its own,
 * so it does not drift and does not answer a wait. The ribbon spans its frame in any proportion, like the web's.
 */
export function AapmRibbon({ style }: { style?: StyleProp<ViewStyle> }) {
  const { scheme } = useAapmTheme()
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={[StyleSheet.absoluteFill, style]}>
      <Image source={PICTURES[scheme]} resizeMode="stretch" fadeDuration={0} style={styles.picture} />
    </View>
  )
}
