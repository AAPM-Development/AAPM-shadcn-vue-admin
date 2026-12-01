import { fieldOf, shakeField, watchInvalidControls } from '@/components/aapm/motion/motion-blur'

import type { MotionModule } from './types'

/**
 * Any field that turns invalid, anywhere in the app, shakes as a whole (label, control and message
 * together), not just its input box. A blocked submit that shakes a dialog or card goes through the
 * same field shake (shake()), and a field that is already shaking is not shaken twice.
 */
const fieldFeedback: MotionModule = () => {
  watchInvalidControls(document.body, control => void shakeField(fieldOf(control)))
}

export default fieldFeedback
