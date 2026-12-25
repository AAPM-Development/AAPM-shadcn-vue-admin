/**
 * The AAPM ribbon and MotionWords for every web stack, bundled without Vue as dist/aapm-words.mjs. Importing it does
 * nothing, so it is safe on a server; each word returns its own cleanup.
 */
export { startAapmWords } from './word-attributes'
export * from '@/components/aapm/motion/words/core'
export { mountRibbon, type Ribbon, type RibbonOptions, type RibbonState } from '@/components/aapm/shell/ribbon'
