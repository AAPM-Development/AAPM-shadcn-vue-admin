/**
 * anime.js 5 (MIT, Julian Garnier) for what it does best: text splitting, scrambling, line drawing, motion
 * paths, timelines and dragging. One lazy chunk; a page without these words never downloads it.
 */
export type AnimeKit = typeof import('./anime-kit')

let kit: Promise<AnimeKit> | undefined

export function loadAnime(): Promise<AnimeKit> {
  // A failed download (offline, new release) may be retried by the next word.
  return kit ??= import('./anime-kit').catch((error) => {
    kit = undefined
    throw error
  })
}
