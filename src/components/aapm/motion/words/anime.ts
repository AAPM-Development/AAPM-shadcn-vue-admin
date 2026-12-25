/**
 * anime.js 5 (MIT, Julian Garnier) for what it does best: text splitting, scrambling, line drawing, motion
 * paths, timelines and dragging. One lazy chunk; a page without these words never downloads it.
 */
export type AnimeKit = Awaited<ReturnType<typeof load>>

async function load() {
  const [{ animate }, { createTimeline }, text, svg, { createDraggable }, { stagger }] = await Promise.all([
    import('animejs/animation'),
    import('animejs/timeline'),
    import('animejs/text'),
    import('animejs/svg'),
    import('animejs/draggable'),
    import('animejs/utils'),
  ])
  return { animate, createTimeline, createDraggable, stagger, splitText: text.splitText, scrambleText: text.scrambleText, createDrawable: svg.createDrawable, createMotionPath: svg.createMotionPath }
}

let kit: ReturnType<typeof load> | undefined

export function loadAnime(): ReturnType<typeof load> {
  // A failed download (offline, new release) may be retried by the next word.
  return kit ??= load().catch((error) => {
    kit = undefined
    throw error
  })
}
