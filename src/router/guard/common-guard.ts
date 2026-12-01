import type { Router } from 'vue-router'

import nprogress from 'nprogress'

import { pageTitle } from '../page-title'

/**
 * Global router guard: the progress bar, and a per-page browser tab title from `meta.title`.
 */
export function setupCommonGuard(router: Router) {
  router.beforeEach(() => {
    nprogress.start()
  })

  router.afterEach((to) => {
    nprogress.done()
    if (typeof document !== 'undefined')
      document.title = pageTitle(to.meta.title)
  })
}
