import type { InjectionKey, Ref } from 'vue'

/** What the search box of the MotionWords page holds; every card decides for itself whether it matches. */
export const WORD_QUERY: InjectionKey<Ref<string>> = Symbol('motion-word-query')
