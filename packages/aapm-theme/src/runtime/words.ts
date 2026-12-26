/**
 * The AAPM ribbon and MotionWords for every web stack, bundled without Vue as dist/aapm-words.mjs. Importing it does
 * nothing, so it is safe on a server; each word returns its own cleanup.
 */
export * from './words-base'
export * from '@/components/aapm/motion/words/more'
