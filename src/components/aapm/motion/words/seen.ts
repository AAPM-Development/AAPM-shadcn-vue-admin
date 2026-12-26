type Stop = () => void

/** Calls `run` the first time `el` is really in view (`share` of it), then forgets about it. */
export function onSeen(el: Element, run: () => void, share = 0.35): Stop {
  if (typeof IntersectionObserver !== 'function') {
    run()
    return () => {}
  }
  const watch = new IntersectionObserver((entries) => {
    if (!entries.some(entry => entry.isIntersecting))
      return
    watch.disconnect()
    run()
  }, { threshold: share })
  watch.observe(el)
  return () => watch.disconnect()
}

/** Tells whether something is on screen and the tab in front, so that a loop can rest while nobody looks. */
export function onView(el: Element, change: (visible: boolean) => void): Stop {
  let near = typeof IntersectionObserver !== 'function'
  let last: boolean | undefined
  const tell = () => {
    const now = near && document.visibilityState !== 'hidden'
    if (now !== last)
      change(last = now)
  }
  const watch = near
    ? undefined
    : new IntersectionObserver((entries) => {
        near = entries.at(-1)!.isIntersecting
        tell()
      })
  watch?.observe(el)
  document.addEventListener('visibilitychange', tell)
  tell()
  return () => {
    watch?.disconnect()
    document.removeEventListener('visibilitychange', tell)
  }
}
