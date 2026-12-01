/** Types for bootstrap-slots.mjs (shared by scripts/build-ui.mjs and the runtime bridge). */
export interface BootstrapSlot {
  slot: string
  match: string
  axes?: Record<string, [value: string, selector: string][]>
  reset?: boolean
}
export declare const BOOTSTRAP_SLOTS: BootstrapSlot[]
export declare const SLOT_EXTRAS: { slot: string, file: string, tag: string }[]
