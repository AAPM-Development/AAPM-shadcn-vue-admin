import type { InjectionKey, MaybeRefOrGetter } from 'vue'

/**
 * Unsaved-changes guard (B2a). Pages register a dirty flag with `useDirtyGuard`; anything that
 * would leave the page — the safe "Kembali", a context switch — awaits `confirmDiscard()`, which
 * resolves at once when nothing is dirty and otherwise after the shell's dialog answers.
 */
export function createUnsavedGuard() {
  const sources = shallowRef<MaybeRefOrGetter<boolean>[]>([])
  const pending = shallowRef<((ok: boolean) => void) | null>(null)
  const isDirty = computed(() => sources.value.some(s => toValue(s)))
  const open = computed(() => pending.value !== null)

  function register(dirty: MaybeRefOrGetter<boolean>) {
    sources.value = [...sources.value, dirty]
    return () => {
      sources.value = sources.value.filter(s => s !== dirty)
    }
  }

  function confirmDiscard(): Promise<boolean> {
    if (!isDirty.value)
      return Promise.resolve(true)
    pending.value?.(false)
    return new Promise((resolve) => {
      pending.value = resolve
    })
  }

  function resolve(ok: boolean) {
    const answer = pending.value
    pending.value = null
    answer?.(ok)
  }

  return { register, isDirty, open, confirmDiscard, resolve }
}

export type UnsavedGuard = ReturnType<typeof createUnsavedGuard>

export const UNSAVED_KEY: InjectionKey<UnsavedGuard> = Symbol('aapm-unsaved-guard')

/** The shell's guard, or a fresh one (always "clean" unless something registers) outside a shell. */
export function useUnsavedGuard(): UnsavedGuard {
  return inject(UNSAVED_KEY, null) ?? createUnsavedGuard()
}

/** Register a page's dirty flag for as long as the calling component is mounted. */
export function useDirtyGuard(dirty: MaybeRefOrGetter<boolean>) {
  const stop = useUnsavedGuard().register(dirty)
  onScopeDispose(stop)
}
