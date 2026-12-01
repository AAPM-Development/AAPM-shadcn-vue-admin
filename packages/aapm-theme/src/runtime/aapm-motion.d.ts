/* @aapm/theme: types for aapm-motion.mjs (and window.AapmMotion from aapm-motion.js). */
export interface StartOptions {
  /** Translate Bootstrap 5.3 markup to the data-slot contract. Default 'auto': when Bootstrap is on the page. */
  bootstrap?: boolean | 'auto'
}
export type SoundName = 'blocked' | 'error' | 'success' | 'notify' | 'tick' | 'pop'

/** Starts the AAPM motion modules, mounts the blur filters, and bridges Bootstrap. Idempotent. */
export declare function startAapmMotion(options?: StartOptions): void
/** Blocked action: the buzz, then every invalid field under `el` (or `el` itself) shakes. */
export declare function shake(el: HTMLElement | null | undefined, amplitude?: number): Promise<void>
/** One field shakes as a whole (label, control and message together). */
export declare function shakeField(field: HTMLElement | null | undefined, amplitude?: number): Promise<void>
/** Focuses the first control marked aria-invalid="true" inside `root`. */
export declare function focusFirstInvalid(root: HTMLElement | null | undefined): void
export declare const sound: { play: (name: SoundName) => void }
export declare function isSoundEnabled(): boolean
export declare function setSoundEnabled(on: boolean): void
/** Names of the motion modules the runtime starts (same list as the Vue app). */
export declare const MOTION_MODULE_NAMES: string[]
