import type { StyleProp, TextStyle } from 'react-native'

import { useEffect, useRef } from 'react'
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'

import { SPRING } from './motion'
import { ALWAYS, useAapmTheme, useReducedMotion } from './theme'
import { TYPE } from './tokens'

const WHEEL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0]
const isDigit = (sign: string) => sign >= '0' && sign <= '9'
const turn = (n: number) => ((n % 10) + 10) % 10

const styles = StyleSheet.create({ row: { flexDirection: 'row' } })

/** Compares two finished figures by their digits alone. */
function grows(before: string, now: string) {
  const [a, b] = [before, now].map(text => text.replace(/\D/g, '').replace(/^0+/, '')) as [string, string]
  return a.length === b.length ? b > a : b.length > a.length
}

/**
 * Digits that roll from the old figure to the new one, up when it grows and down when it falls. `text` is the finished
 * figure: `new Intl.NumberFormat('id-ID').format(stock)`.
 */
export function AapmRollingNumber({ text, style }: { text: string, style?: StyleProp<TextStyle> }) {
  const { colors } = useAapmTheme()
  const { fontScale } = useWindowDimensions()
  const last = useRef({ text, rises: true })
  if (last.current.text !== text)
    last.current = { text, rises: grows(last.current.text, text) }
  const figures = StyleSheet.flatten([TYPE.base, { color: colors.foreground }, style, { fontVariant: ['tabular-nums'] }]) as TextStyle & { lineHeight: number }
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={text} style={styles.row}>
      {[...text].map((sign, i) => {
        // Counted from the right: the units stay the units when a figure gains a digit.
        const place = text.length - i
        return isDigit(sign)
          ? <Digit key={place} value={Number(sign)} rises={last.current.rises} height={figures.lineHeight * fontScale} style={figures} />
          : <Text key={place} style={figures}>{sign}</Text>
      })}
    </View>
  )
}

function Digit({ value, rises, height, style }: { value: number, rises: boolean, height: number, style: TextStyle }) {
  const reduced = useReducedMotion()
  // Turns like the wheel of a counter: it keeps going past 9 and comes round to 0.
  const rest = useRef(value)
  const wheel = useSharedValue(value)
  useEffect(() => {
    const steps = rises ? turn(value - rest.current) : -turn(rest.current - value)
    if (!steps)
      return
    rest.current += steps
    wheel.value = reduced ? rest.current : withSpring(rest.current, { ...SPRING.soft, ...ALWAYS })
  }, [reduced, rises, value, wheel])
  const rolled = useAnimatedStyle(() => ({ transform: [{ translateY: -(((wheel.value % 10) + 10) % 10) * height }] }))
  return (
    <View style={{ height, overflow: 'hidden' }}>
      <Animated.View style={rolled}>
        {/* A line of text is rounded up to whole pixels; without a height of its own a 9 would stand nine roundings too low. */}
        {WHEEL.map((digit, i) => <Text key={i} style={[style, { height }]}>{digit}</Text>)}
      </Animated.View>
    </View>
  )
}
