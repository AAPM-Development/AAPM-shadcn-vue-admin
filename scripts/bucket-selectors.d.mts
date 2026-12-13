/** Types for scripts/bucket-selectors.mjs (imported by the @aapm/theme tests). */
export type Specificity = [ids: number, classes: number, types: number]
export interface BucketStats { selectors: number, universal: number, blinkUniversal: number, unfiltered: number, unreadable: number }
export declare function splitList(list: string): string[]
export declare function splitRightmost(sel: string): { prefix: string, compound: string }
export declare function tokens(compound: string): string[]
export declare function specificity(sel: string): Specificity
export declare function isUniversal(sel: string, options?: { strict?: boolean }): boolean
export declare function readable(sel: string): boolean
export declare function filtered(sel: string): boolean
export declare function rewriteSelector(sel: string): string[]
export declare function bucketSelectors(css: string): { css: string, rewritten: number }
export declare function bucketStats(css: string): BucketStats
export declare function selectorLists(css: string): string[]
