/** React Native: TypeScript the app compiles itself. Springs keep their physical numbers; Reanimated takes them as they are. */
import { lines } from './shared.mjs'

const literal = value => JSON.stringify(value, null, 2)

export function reactNative(spec, { banner, read }) {
  const head = what => banner(what, ['//', ''])
  const { duration, stagger, spring, easing } = spec.motion
  const outlines = (names, solid) => lines(Object.entries(names), ([k, path]) => `  ${k}: { path: '${path}', solid: ${solid} },`)
  return {
    'tokens.ts': `${head('colours, radius, spacing and type for React Native')}export const COLORS = ${literal(spec.colors)} as const
export const TONES = ${literal(spec.tones)} as const
export const RADIUS = ${literal(spec.radius)} as const
/** One spacing step; use multiples of it. */
export const SPACE = ${spec.spacing}
export const FONT = ${literal({ sans: spec.font.sans, display: spec.font.display })} as const
export const TYPE = ${literal(Object.fromEntries(Object.entries(spec.type).map(([k, t]) => [k, { fontSize: t.size, lineHeight: t.line }])))} as const
`,
    'motion.ts': `${head('durations, easings and springs for React Native')}/** Milliseconds. */
export const DURATION = ${literal(duration)} as const

/** Control points for \`Easing.bezier(...EASING.out)\`. */
export const EASING = ${literal(easing)} as const

/** Physical springs for \`withSpring(to, SPRING.settle)\`; add \`velocity\` when a finger lets go. */
export const SPRING = ${literal(spring)} as const

/** Milliseconds item \`index\` of \`count\` waits: ${stagger.step} apart, the whole list started within ${stagger.cap}. */
export function staggerDelay(index: number, count: number): number {
  return count > 1 ? index * Math.min(${stagger.step}, ${stagger.cap} / (count - 1)) : 0
}

export const FEEL = ${literal((({ loader, ...feel }) => feel)(spec.kit))} as const

/** Geometry and timing of the loader. */
export const LOADER = ${literal(spec.kit.loader)} as const
`,
    'outlines.ts': `${head('the emblem and the icon outlines')}/** An outline on a 24 grid. Stroke outlines are drawn as lines, solid ones are filled. */
export interface AapmOutline { path: string, solid: boolean }

export const GLYPHS = {
${outlines(spec.glyphs, false)}
} as const satisfies Record<string, AapmOutline>

export const SHAPES = {
${outlines(spec.shapes, true)}
} as const satisfies Record<string, AapmOutline>

export const MARK = ${literal(spec.mark)} as const
`,
    // The web's own algorithm. The directive lets Reanimated run it on the UI thread.
    'shape.ts': `'worklet'\n\n${head('the morph of the web kit, unchanged')}${read('src/components/aapm/motion/words/shape.ts')}`,
  }
}
