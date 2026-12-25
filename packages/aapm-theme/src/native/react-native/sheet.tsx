import type { ReactNode } from 'react'
import type { StyleProp, ViewStyle } from 'react-native'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Modal, PanResponder, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native'
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'

import { FEEL, SPRING } from './motion'
import { ALWAYS, CALM, useAapmTheme, useReducedMotion } from './theme'
import { RADIUS, SPACE } from './tokens'

const styles = StyleSheet.create({
  fill: { flex: 1 },
  shade: { backgroundColor: 'black' },
  sheet: { position: 'absolute', bottom: 0, width: '100%', maxWidth: 640, alignSelf: 'center', borderTopLeftRadius: RADIUS.shell, borderTopRightRadius: RADIUS.shell },
  handle: { alignSelf: 'center', width: SPACE * 9, height: SPACE, marginVertical: SPACE * 3, borderRadius: SPACE / 2 },
  below: { position: 'absolute', top: '100%', left: 0, right: 0 },
})

/** Resistance past an edge: the further you pull, the less it gives. */
export function rubberband(over: number, size: number): number {
  'worklet'
  return size ? Math.sign(over) * (1 - 1 / ((Math.abs(over) * FEEL.pull.give) / size + 1)) * size : 0
}

export interface AapmSheetProps {
  open: boolean
  /** Asked by the Back button, the area behind the sheet and a pull; the sheet leaves when `open` does. */
  onClose: () => void
  label: string
  /** Add the bottom safe area here. */
  style?: StyleProp<ViewStyle>
  children?: ReactNode
}

/**
 * Choices near the thumb. The sheet follows the finger 1:1, resists being pulled above its place, and on release takes
 * over the speed of the finger. A part that scrolls keeps its own drag; pull the handle or a part that does not.
 */
export function AapmSheet({ open, onClose, label, style, children }: AapmSheetProps) {
  const { colors } = useAapmTheme()
  const reduced = useReducedMotion()
  const screen = useWindowDimensions().height
  const [mounted, setMounted] = useState(open)
  if (open && !mounted)
    setMounted(true)
  // In heights of the sheet: 0 in place, 1 below the edge. Known before the sheet is measured.
  const away = useSharedValue(1)
  const height = useSharedValue(screen)

  const settle = useCallback((velocity = 0) => {
    const to = open ? 0 : 1
    const rest = (finished?: boolean) => {
      'worklet'
      if (finished && to === 1)
        scheduleOnRN(setMounted, false)
    }
    away.value = reduced ? withTiming(to, CALM, rest) : withSpring(to, { ...SPRING.sheet, ...ALWAYS, velocity }, rest)
  }, [away, open, reduced])
  useEffect(() => settle(), [settle])

  const pull = useMemo(() => {
    let from = 0
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => !reduced && Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderGrant: () => {
        cancelAnimation(away)
        from = away.value * height.value
      },
      onPanResponderMove: (_, g) => {
        const y = from + g.dy
        away.value = (y < 0 ? rubberband(y, height.value) : y) / height.value
      },
      onPanResponderEnd: (_, g) => {
        const speed = g.vy * 1000
        if (from + g.dy + speed * FEEL.pull.coast > height.value / 3)
          onClose()
        settle(Math.max(-40, Math.min(40, speed / height.value)))
      },
    })
  }, [away, height, onClose, reduced, settle])

  const shade = useAnimatedStyle(() => ({ opacity: 0.4 * Math.min(1, Math.max(0, 1 - away.value)) }))
  // Always both: the phone's setting can change while the app runs, and a value that is no longer written stays as it was.
  const place = useAnimatedStyle(() => ({
    opacity: reduced ? 1 - away.value : 1,
    transform: [{ translateY: reduced ? 0 : away.value * height.value }],
  }))
  if (!mounted)
    return null
  return (
    <Modal transparent visible statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.shade, shade]}>
        <Pressable style={styles.fill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Tutup" />
      </Animated.View>
      <Animated.View
        accessibilityViewIsModal
        accessibilityLabel={label}
        onAccessibilityEscape={onClose}
        onLayout={event => (height.value = event.nativeEvent.layout.height)}
        style={[styles.sheet, { backgroundColor: colors.popover }, style, place]}
        {...pull.panHandlers}
      >
        <View style={[styles.handle, { backgroundColor: colors.border }]} />
        {children}
        {/* The surface goes on below the edge, so an overshoot or a pull upwards never shows a gap. */}
        <View pointerEvents="none" style={[styles.below, { height: screen, backgroundColor: colors.popover }]} />
      </Animated.View>
    </Modal>
  )
}
