import type { ReactNode } from 'react'
import type { GestureResponderEvent, PressableProps, StyleProp, ViewStyle } from 'react-native'

import { useCallback, useEffect } from 'react'
import { Pressable } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated'

import { DURATION, EASING, FEEL, SPRING, staggerDelay } from './motion'
import { ALWAYS, CALM, useReducedMotion } from './theme'

const AnimatedPressable = Animated.createAnimatedComponent(Pressable)

/** A Pressable that gives 2% under the finger. Under reduced motion it dims instead. */
export function AapmPressable({ style, onPressIn, onPressOut, ...rest }: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion()
  const depth = useSharedValue(0)
  const given = useAnimatedStyle(() => ({
    opacity: reduced ? 1 - 0.2 * depth.value : 1,
    transform: [{ scale: reduced ? 1 : 1 + (FEEL.press.scale - 1) * depth.value }],
  }))
  const down = (event: GestureResponderEvent) => {
    depth.value = withTiming(1, reduced ? CALM : { duration: DURATION.press, easing: Easing.bezier(...EASING.out), ...ALWAYS })
    onPressIn?.(event)
  }
  const up = (event: GestureResponderEvent) => {
    depth.value = reduced ? withTiming(0, CALM) : withSpring(0, { ...SPRING.snap, ...ALWAYS })
    onPressOut?.(event)
  }
  return <AnimatedPressable {...rest} onPressIn={down} onPressOut={up} style={[style, given]} />
}

export interface AapmEnterProps { index?: number, count?: number, style?: StyleProp<ViewStyle>, children?: ReactNode }

/** Rises into place once, item after item. For a short list that was just opened, not for the rows of a FlatList. */
export function AapmEnter({ index = 0, count = 1, style, children }: AapmEnterProps) {
  const reduced = useReducedMotion()
  const shown = useSharedValue(0)
  useEffect(() => {
    shown.value = reduced
      ? withTiming(1, CALM)
      : withDelay(staggerDelay(index, count), withTiming(1, { duration: DURATION.enter, easing: Easing.bezier(...EASING.out), ...ALWAYS }), ALWAYS.reduceMotion)
  }, []) // once: an item that moves in the list does not enter again
  const entrance = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateY: reduced ? 0 : (1 - shown.value) * FEEL.enter.rise }],
  }))
  return <Animated.View style={[style, entrance]}>{children}</Animated.View>
}

/**
 * Refused: the field that is wrong shakes once, label and message with it. `const [style, shake] = useShake()`, the
 * style on an `Animated.View` around the field. Under reduced motion the field blinks instead.
 */
export function useShake() {
  const reduced = useReducedMotion()
  const x = useSharedValue(0)
  const shown = useSharedValue(1)
  const style = useAnimatedStyle(() => ({ opacity: shown.value, transform: [{ translateX: x.value }] }))
  const shake = useCallback(() => {
    if (reduced) {
      shown.value = 0.4
      shown.value = withTiming(1, CALM)
      return
    }
    const { amplitude, duration, easing, swings } = FEEL.shake
    const step = { duration: duration / (swings.length - 1), easing: Easing.bezier(...easing), ...ALWAYS }
    x.value = withSequence(ALWAYS.reduceMotion, ...swings.slice(1).map(swing => withTiming(swing * amplitude, step)))
  }, [reduced, shown, x])
  return [style, shake] as const
}
