import type { RouteRecordNormalized } from 'vue-router'

import type { RouteFact } from '@/design-system/contracts'

const normalize = (path: string) => (path.length > 1 ? path.replace(/\/+$/, '') : path) || '/'

/**
 * Route records → the facts the navigation builders read. Layout wrappers repeat a page's path
 * without its meta, so only titled records count, once per path.
 */
export function routeFacts(records: Pick<RouteRecordNormalized, 'path' | 'meta'>[]): RouteFact[] {
  const facts = new Map<string, RouteFact>()
  for (const record of records) {
    const { title, shortTitle, permission, parent, bottomNav, focus, icon } = record.meta
    if (!title)
      continue
    const path = normalize(record.path)
    if (!facts.has(path)) {
      const meta: RouteFact['meta'] = { title }
      if (shortTitle)
        meta.shortTitle = shortTitle
      if (permission)
        meta.permission = permission
      if (parent)
        meta.parent = parent
      if (bottomNav)
        meta.bottomNav = bottomNav
      if (focus)
        meta.focus = focus
      if (icon)
        meta.icon = icon
      facts.set(path, { path, meta })
    }
  }
  return [...facts.values()]
}
