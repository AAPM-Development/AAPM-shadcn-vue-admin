import { useEffect, useState } from 'react'
import { AccessibilityInfo, useColorScheme } from 'react-native'
import { Easing, ReduceMotion, useReducedMotion as useReducedMotionAtStart } from 'react-native-reanimated'

import { DURATION } from './motion'
import { COLORS, TONES } from './tokens'

export type AapmColors = Record<keyof typeof COLORS.light, string>

/** The colours of the phone's light or dark mode. `Appearance.setColorScheme` overrides it for the whole app. */
export function useAapmTheme() {
  const scheme: 'light' | 'dark' = useColorScheme() === 'dark' ? 'dark' : 'light'
  return { scheme, colors: COLORS[scheme] as AapmColors, tones: TONES[scheme] }
}

/** Reanimated's hook reads the setting once, when the app starts; this one follows it. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(useReducedMotionAtStart())
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduced)
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced)
    return () => listener.remove()
  }, [])
  return reduced
}

/** The kit decides itself what reduced motion shows, so Reanimated must not skip what is left. */
export const ALWAYS = { reduceMotion: ReduceMotion.Never }

/** The short fade that stands in for travel when motion is reduced. */
export const CALM = { duration: DURATION.reduced, easing: Easing.linear, ...ALWAYS }
