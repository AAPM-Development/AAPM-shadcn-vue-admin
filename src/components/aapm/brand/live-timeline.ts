/**
 * The AAPM Cloud ERP intro as it plays on erp.aapm.co.id: one timeline of tweens, repeated every
 * 19 seconds with a 0.7 second pause. Values and eases are the live site's (its GSAP power, expo
 * and back curves), written out as data and sampled per frame, so the logo runs without GSAP.
 * Every value is in SVG user units; the component writes them to CSS transforms.
 */

/** Seconds until the last tween ends. */
export const LIVE_LENGTH = 19
export const LIVE_REPEAT_DELAY = 0.7
/** Seconds until the lockup stands complete and the light pass has left it. */
export const LIVE_SETTLED = 4.5
export const LIVE_CYCLE = LIVE_LENGTH + LIVE_REPEAT_DELAY

/** The emblem's resting fit: centred on the artwork and scaled up (the large start). */
export interface Mark { x: number, y: number, scale: number }
export type Prop = 'x' | 'y' | 'scale' | 'rotate' | 'opacity' | 'xPercent'
export type Values = Partial<Record<Prop, number>>
export type Ease = (t: number) => number
export interface Tween { at: number, dur: number, ease: Ease, to: Values, from?: Values }
export interface Track { base: Values, keys: Prop[], tweens: Tween[] }
export interface Counts { fills: number, letters: number, subs: number }
export interface Scene { icon: Values, fills: Values[], letters: Values[], subs: Values[], light: Values }

function power(n: number) {
  return {
    in: (t: number) => t ** n,
    out: (t: number) => 1 - (1 - t) ** n,
    inOut: (t: number) => (t < 0.5 ? 2 ** (n - 1) * t ** n : 1 - 2 ** (n - 1) * (1 - t) ** n),
  }
}
const expoInOut = (t: number) => (t === 0 ? 0 : t === 1 ? 1 : t < 0.5 ? 2 ** (20 * t - 10) / 2 : (2 - 2 ** (10 - 20 * t)) / 2)
const backOut = (s: number): Ease => t => ((t - 1) * (t - 1) * ((s + 1) * (t - 1) + s)) + 1

const EASE = {
  power4Out: power(4).out,
  power3In: power(3).in,
  power3InOut: power(3).inOut,
  power2InOut: power(2).inOut,
  expoInOut,
  backOut135: backOut(1.35),
  backOut115: backOut(1.15),
}

const DEFAULTS: Record<Prop, number> = { x: 0, y: 0, scale: 1, rotate: 0, opacity: 1, xPercent: 0 }

function track(base: Values, tweens: Tween[]): Track {
  const keys = new Set<Prop>([...Object.keys(base) as Prop[], ...tweens.flatMap(tw => Object.keys(tw.to) as Prop[])])
  return { base, keys: [...keys], tweens }
}

/** Every tween of the intro, per element, in the live site's order and timing. */
export function liveTracks(mark: Mark, counts: Counts) {
  const icon = track({ x: mark.x, y: mark.y, scale: mark.scale, rotate: -12, opacity: 1 }, [
    { at: 0, dur: 1.1, ease: EASE.power4Out, from: { rotate: -12 }, to: { rotate: 0 } },
    { at: 1.05, dur: 1.2, ease: EASE.expoInOut, to: { x: 0, y: 0, scale: 1 } },
    { at: 17.25, dur: 1.1, ease: EASE.expoInOut, to: { x: mark.x, y: mark.y, scale: mark.scale } },
    { at: 18.35, dur: 0.65, ease: EASE.power2InOut, to: { rotate: -12 } },
  ])

  const fills = Array.from({ length: counts.fills }, (_, i) => track({ scale: 0.86, opacity: 1 }, [
    { at: i * 0.12, dur: 0.95, ease: EASE.backOut135, from: { scale: 0.86 }, to: { scale: 1 } },
  ]))

  const letters = Array.from({ length: counts.letters }, (_, i) => {
    const startX = (i - 1.5) * 2
    return track({ x: startX, y: 5, rotate: -4, opacity: 0 }, [
      { at: 1.48 + i * 0.11, dur: 1.05, ease: EASE.backOut115, from: { x: startX, y: 5, rotate: -4, opacity: 0 }, to: { x: 0, y: 0, rotate: 0, opacity: 1 } },
      { at: 17.1 + (counts.letters - 1 - i) * 0.07, dur: 0.65, ease: EASE.power3In, to: { y: -3, opacity: 0 } },
    ])
  })

  const subs = Array.from({ length: counts.subs }, (_, i) => track({ y: 1.8, opacity: 0 }, [
    { at: 2.3 + i * 0.055, dur: 0.7, ease: EASE.power4Out, from: { y: 1.8, opacity: 0 }, to: { y: 0, opacity: 1 } },
    { at: 17 + (counts.subs - 1 - i) * 0.025, dur: 0.45, ease: EASE.power3InOut, to: { y: -1, opacity: 0 } },
  ]))

  const light = track({ xPercent: -120, opacity: 0 }, [
    { at: 3.25, dur: 0.25, ease: EASE.power3InOut, to: { opacity: 0.65 } },
    { at: 3.25, dur: 1.2, ease: EASE.power2InOut, to: { xPercent: 120 } },
    { at: 4.18, dur: 0.25, ease: EASE.power3InOut, to: { opacity: 0 } },
  ])

  return { icon, fills, letters, subs, light }
}

/** One element's values at time `t` (seconds into the cycle): each property follows its last started tween. */
export function poseOf(tr: Track, t: number): Values {
  const out: Values = {}
  for (const key of tr.keys) {
    let value = tr.base[key] ?? DEFAULTS[key]
    for (const tw of tr.tweens) {
      const to = tw.to[key]
      if (to === undefined || t < tw.at)
        continue
      const from = tw.from?.[key] ?? value
      const p = Math.min(1, (t - tw.at) / tw.dur)
      value = from + (to - from) * tw.ease(p)
    }
    out[key] = value
  }
  return out
}

/** The whole intro sampled at a clock value (any number of seconds; the cycle repeats). */
export function liveTimeline(mark: Mark, counts: Counts) {
  const tracks = liveTracks(mark, counts)
  return {
    sample(clock: number): Scene {
      // The 0.7s pause holds the last frame; the next cycle starts from the first.
      const t = Math.min(LIVE_LENGTH, clock % LIVE_CYCLE)
      return {
        icon: poseOf(tracks.icon, t),
        fills: tracks.fills.map(tr => poseOf(tr, t)),
        letters: tracks.letters.map(tr => poseOf(tr, t)),
        subs: tracks.subs.map(tr => poseOf(tr, t)),
        light: poseOf(tracks.light, t),
      }
    },
  }
}
