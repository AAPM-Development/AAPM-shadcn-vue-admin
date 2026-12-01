/**
 * The shared directional motion-blur filters (#aapm-mb-{x|y}-{1..5}) that motion-blur.ts switches
 * between. One definition for every renderer: App.vue mounts them with v-for, and the framework-free
 * runtime in @aapm/theme (aapm-motion.js) mounts `blurFiltersMarkup()` into the page.
 * Levels 1–5 smear 0.6 / 1.2 / 2 / 3 / 4px along one axis only.
 */
export const BLUR_STEPS = [0.6, 1.2, 2, 3, 4] as const

export interface BlurFilter {
  id: string
  x: string
  y: string
  width: string
  height: string
  stdDeviation: string
}

export const BLUR_FILTERS: BlurFilter[] = (['y', 'x'] as const).flatMap(axis => BLUR_STEPS.map((step, i) => ({
  id: `aapm-mb-${axis}-${i + 1}`,
  ...(axis === 'y'
    ? { x: '-2%', y: '-20%', width: '104%', height: '140%', stdDeviation: `0 ${step}` }
    : { x: '-20%', y: '-2%', width: '140%', height: '104%', stdDeviation: `${step} 0` }),
})))

/** The same filters as one hidden <svg> string, for pages without Vue. */
export function blurFiltersMarkup(): string {
  const filters = BLUR_FILTERS.map(f =>
    `<filter id="${f.id}" x="${f.x}" y="${f.y}" width="${f.width}" height="${f.height}" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="${f.stdDeviation}" /></filter>`,
  ).join('')
  return `<svg aria-hidden="true" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none" data-aapm-blur-filters>${filters}</svg>`
}
