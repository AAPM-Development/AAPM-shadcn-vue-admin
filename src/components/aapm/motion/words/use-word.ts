import type { Ref } from 'vue'

/**
 * Attaches a motion word to an element for as long as the element exists:
 *   const button = useTemplateRef<HTMLElement>('button')
 *   useWord(button, magnetic)
 */
export function useWord<T extends Element>(target: Readonly<Ref<T | null | undefined>>, attach: (el: T) => (() => void) | { stop: () => void }) {
  watch(target, (el, _, onCleanup) => {
    if (!el)
      return
    const word = attach(el)
    onCleanup(typeof word === 'function' ? word : word.stop)
  }, { immediate: true, flush: 'post' })
}
