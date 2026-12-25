import type { ReactNode } from 'react'
import type { StyleProp, ViewStyle } from 'react-native'
import type { SharedValue } from 'react-native-reanimated'

import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { cancelAnimation, Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'
import Svg, { Circle, Defs, G, LinearGradient, Path, Stop } from 'react-native-svg'

import { LOADER } from './motion'
import { MARK } from './outlines'
import { ALWAYS, useAapmTheme, useReducedMotion } from './theme'

const { orbit: ORBIT, pure: PURE } = LOADER
const PARTS = Object.keys(MARK) as (keyof typeof MARK)[]
const HOUR = 3_600_000
const isAccent = (part: string) => (LOADER.accent as readonly string[]).includes(part)
const AnimatedPath = Animated.createAnimatedComponent(Path)
const easeWave = Easing.bezierFn(...LOADER.easing)
const easeArc = Easing.bezierFn(...ORBIT.arc.easing)

const styles = StyleSheet.create({ centre: { alignItems: 'center', justifyContent: 'center' } })

interface Colors { mark: string, accent: string, track: string }
/** Milliseconds since the loader appeared; below zero nothing moves. */
type Clock = SharedValue<number>

export interface AapmLoaderProps extends Partial<Colors> {
  /** `orbit`: a region or a page that waits. `pure`: the emblem alone, inside a button; pass its text colour. */
  kind?: 'orbit' | 'pure'
  size?: number
  label?: string
  style?: StyleProp<ViewStyle>
}

/** The AAPM mark of every wait. It stands still, but visible, under reduced motion. */
export function AapmLoader({ kind = 'orbit', size = kind === 'orbit' ? 48 : 20, label = 'Memuat data', style, ...own }: AapmLoaderProps) {
  const { colors } = useAapmTheme()
  const reduced = useReducedMotion()
  const clock = useSharedValue(-1)
  useEffect(() => {
    if (reduced)
      return
    clock.value = 0
    clock.value = withRepeat(withTiming(HOUR, { duration: HOUR, easing: Easing.linear, ...ALWAYS }), -1)
    return () => {
      cancelAnimation(clock)
      clock.value = -1
    }
  }, [clock, reduced])
  const Mark = kind === 'orbit' ? Orbit : Pure
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} style={[{ width: size, height: size }, styles.centre, style]}>
      <Mark clock={clock} size={size} mark={own.mark ?? colors.waitMark} accent={own.accent ?? colors.waitAccent} track={own.track ?? colors.waitTrack} />
    </View>
  )
}

/** 0 at rest, 1 at the peak of the period, 0 again at the end; each way with the same easing. */
function swell(ms: number, delay: number, period: number, peak = 0.5): number {
  'worklet'
  const at = (Math.max(0, ms - delay) % period) / period
  return at < peak ? easeWave(at / peak) : 1 - easeWave((at - peak) / (1 - peak))
}

function mix(pair: readonly [number, number], k: number): number {
  'worklet'
  return pair[0] + (pair[1] - pair[0]) * k
}

/** A piece of the orbit, both numbers in percent of the circle. */
function arc(start: number, length: number): string {
  'worklet'
  const point = (percent: number) => {
    const angle = (percent / 50) * Math.PI
    return `${ORBIT.box / 2 + ORBIT.radius * Math.cos(angle)} ${ORBIT.box / 2 + ORBIT.radius * Math.sin(angle)}`
  }
  return `M${point(start)}A${ORBIT.radius} ${ORBIT.radius} 0 ${length > 50 ? 1 : 0} 1 ${point(start + length)}`
}

const Layer = ({ box, children }: { box: string, children: ReactNode }) => <Svg width="100%" height="100%" viewBox={box} fill="none">{children}</Svg>

function Orbit({ clock, mark, accent, track }: Colors & { clock: Clock }) {
  const box = `0 0 ${ORBIT.box} ${ORBIT.box}`
  const middle = ORBIT.box / 2
  const spin = useAnimatedStyle(() => ({
    transform: [{ rotate: `${clock.value < 0 ? 0 : ((clock.value % ORBIT.spin.duration) / ORBIT.spin.duration) * ORBIT.spin.degrees}deg` }],
  }))
  const breathe = useAnimatedStyle(() => ({
    transform: [{ scale: clock.value < 0 ? 1 : mix([1, ORBIT.breathe.scale], swell(clock.value, 0, ORBIT.breathe.duration)) }],
  }))
  const light = useAnimatedProps(() => {
    if (clock.value < 0)
      return { d: arc(0, ORBIT.still) }
    const at = ((clock.value % ORBIT.arc.duration) / ORBIT.arc.duration) * 2
    const half = at < 1 ? 0 : 1
    const k = easeArc(at - half)
    const { start, length } = ORBIT.arc
    return { d: arc(mix([start[half], start[half + 1]!], k), mix([length[half], length[half + 1]!], k)) }
  })
  return (
    <>
      <View style={StyleSheet.absoluteFill}>
        <Layer box={box}><Circle cx={middle} cy={middle} r={ORBIT.radius} stroke={track} strokeWidth={ORBIT.trackWidth} /></Layer>
      </View>
      <Animated.View style={[StyleSheet.absoluteFill, spin]}>
        <Layer box={box}>
          <Defs>
            <LinearGradient id="light" gradientUnits="userSpaceOnUse" x1={ORBIT.light[0]} y1={ORBIT.light[0]} x2={ORBIT.light[1]} y2={ORBIT.light[1]}>
              <Stop offset={0} stopColor={mark} />
              <Stop offset={1} stopColor={accent} />
            </LinearGradient>
          </Defs>
          <AnimatedPath animatedProps={light} stroke="url(#light)" strokeWidth={ORBIT.arcWidth} strokeLinecap="round" />
        </Layer>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, breathe]}>
        <Layer box={box}>
          <G transform={`translate(${ORBIT.emblem.x} ${ORBIT.emblem.y}) scale(${ORBIT.emblem.scale})`}>
            {PARTS.map(part => <OrbitPart key={part} part={part} clock={clock} color={isAccent(part) ? accent : mark} />)}
          </G>
        </Layer>
      </Animated.View>
    </>
  )
}

interface PartProps { part: keyof typeof MARK, clock: Clock, color: string }

function OrbitPart({ part, clock, color }: PartProps) {
  const { duration, parts } = ORBIT.wave
  const { delay, opacity } = parts[part]
  const wave = useAnimatedProps(() => ({ fillOpacity: clock.value < 0 ? 1 : mix([1, opacity], swell(clock.value, delay, duration)) }))
  return <AnimatedPath d={MARK[part]} fill={color} fillRule="evenodd" animatedProps={wave} />
}

function Pure({ size, clock, mark, accent }: Colors & { size: number, clock: Clock }) {
  const [,, width, height] = PURE.box
  return (
    <View style={{ width: (size * width) / height, height: size }}>
      {PARTS.map(part => <PurePart key={part} part={part} clock={clock} color={isAccent(part) ? accent : mark} fit={size / height} />)}
    </View>
  )
}

/** Each part moves around its own point, so each is its own layer. */
function PurePart({ part, clock, color, fit }: PartProps & { fit: number }) {
  const { delay, opacity, scale, y, origin } = PURE.parts[part]
  const [left, top, width, height] = PURE.box
  const wave = useAnimatedStyle(() => {
    if (clock.value < 0)
      return { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] }
    const k = swell(clock.value, delay, PURE.duration, PURE.peak)
    return { opacity: mix(opacity, k), transform: [{ translateY: mix(y, k) * fit }, { scale: mix(scale, k) }] }
  })
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: [(origin[0] - left) * fit, (origin[1] - top) * fit, 0] }, wave]}>
      <Layer box={`${left} ${top} ${width} ${height}`}><Path d={MARK[part]} fill={color} fillRule="evenodd" /></Layer>
    </Animated.View>
  )
}
