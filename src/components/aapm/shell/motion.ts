import { AAPM_EASE, prefersReducedMotion } from '@/components/aapm/motion/easing'

/**
 * The shared-pill transition for the active menu item (sidebar and phone nav): one timing for both,
 * and an instant move when motion is reduced.
 */
export function activePillTransition() {
  return prefersReducedMotion() ? { duration: 0 } : { duration: 0.38, ease: AAPM_EASE.emphasis }
}
