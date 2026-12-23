import { computed, shallowRef } from 'vue'

/**
 * "Memuat data…": one line at the bottom right for work that takes longer than a moment. It only fills time that is lost anyway:
 * it appears after 300ms, leaves the moment the work is done, and nothing ever waits for it.
 */
const GRACE_MS = 300
const DEFAULT_LABEL = 'Memuat data…'

const jobs = shallowRef<readonly { label: string }[]>([])

/** The one AppToasts that draws: a second one stays silent instead of showing every message twice. */
export const toastsOwner = shallowRef<symbol>()

/** What is being waited for: the newest job, or nothing. */
export const waitLabel = computed(() => jobs.value.at(-1)?.label ?? '')

/** Starts waiting; call the function it returns when the work is done, whatever the outcome. */
export function beginWait(label = DEFAULT_LABEL): () => void {
  if (typeof window === 'undefined')
    return () => {}
  const job = { label }
  const timer = setTimeout(() => (jobs.value = [...jobs.value, job]), GRACE_MS)
  return () => {
    clearTimeout(timer)
    if (jobs.value.includes(job))
      jobs.value = jobs.value.filter(other => other !== job)
  }
}

/** `const rows = await waitFor(fetchRows())`: the result, or the error, of the work itself. */
export async function waitFor<T>(work: Promise<T> | (() => Promise<T>), label?: string): Promise<T> {
  const done = beginWait(label)
  try {
    return await (typeof work === 'function' ? work() : work)
  }
  finally {
    done()
  }
}
