/** Types for scripts/theme-values.mjs (imported by the @aapm/theme tests). */
export interface Rgba { r: number, g: number, b: number, a: number }
export declare function blocks(css: string): { selector: string, body: string }[]
export declare function declarations(body: string): Map<string, string>
export declare function parseColor(input: string): Rgba | null
export declare function toHex(color: Rgba): string
export declare function toTriplet(color: Rgba): string
export declare function parseLength(input: string): number
export declare function camel(name: string): string
export declare function contrast(a: Rgba, b: Rgba): number
export declare class TokenSet {
  constructor(maps: { root: Map<string, string>, dark: Map<string, string> })
  raw(name: string, scheme: 'light' | 'dark'): string | undefined
  has(name: string): boolean
  text(name: string, scheme: 'light' | 'dark'): string
  color(name: string, scheme: 'light' | 'dark'): Rgba | null
  px(name: string, scheme: 'light' | 'dark'): number
}
