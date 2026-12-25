import { useEffect, useRef } from 'react'
import Animated, { useAnimatedProps, useSharedValue, withSpring } from 'react-native-reanimated'
import Svg, { Path } from 'react-native-svg'

import type { AapmOutline } from './outlines'
import type { MorphPlan } from './shape'

import { SPRING } from './motion'
import { drawMorph, planMorph } from './shape'
import { ALWAYS, useAapmTheme, useReducedMotion } from './theme'

const AnimatedPath = Animated.createAnimatedComponent(Path)

export interface AapmMorphIconProps { outline: AapmOutline, size?: number, color?: string, spring?: keyof typeof SPRING }

/**
 * An icon that turns into the next one: play to pause, menu to close, copy to check. Changing it half way starts from
 * the shape on screen. Name the control it sits in, not the icon.
 */
export function AapmMorphIcon({ outline, size = 24, color, spring = 'settle' }: AapmMorphIconProps) {
  const { path, solid } = outline
  const { colors } = useAapmTheme()
  const reduced = useReducedMotion()
  const ink = color ?? colors.foreground
  const shown = useRef(path)
  const plan = useSharedValue<MorphPlan>({ from: path, to: path, tracks: [] })
  const progress = useSharedValue(1)
  useEffect(() => {
    if (shown.current === path)
      return
    shown.current = path
    // Planned here, drawn on the UI thread: pairing the points takes longer than a frame may.
    plan.value = planMorph(drawMorph(plan.value, progress.value), path)
    progress.value = 0
    progress.value = reduced ? 1 : withSpring(1, { ...SPRING[spring], ...ALWAYS })
  }, [path, plan, progress, reduced, spring])
  const drawn = useAnimatedProps(() => ({ d: drawMorph(plan.value, progress.value) }))
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <AnimatedPath animatedProps={drawn} fill={solid ? ink : 'none'} stroke={solid ? 'none' : ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}
