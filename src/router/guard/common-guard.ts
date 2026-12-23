import type { Router } from 'vue-router'

import { beginWait } from '@/components/aapm/kit/wait'

import { pageTitle } from '../page-title'

/**
 * Global router guard: "Memuat data…" while a page takes longer than a moment, and a per-page browser tab title from `meta.title`.
 */
export function setupCommonGuard(router: Router) {
  let done = () => {}

  router.beforeEach(() => {
    done()
    done = beginWait()
  })

  router.afterEach((to) => {
    done()
    if (typeof document !== 'undefined')
      document.title = pageTitle(to.meta.title)
  })

  router.onError(() => done())
}
