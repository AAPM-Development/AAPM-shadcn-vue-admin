import type { Crumb, NavGroup, NavLink, NavNode, NavOutline, NavOutlineChild, NavOutlineEntry, PageMeta, PermissionState, RouteFact } from '@/design-system/contracts'

import { isNavParent } from '@/design-system/contracts'

/**
 * Navigation builders (B2a). Data in, data out: the menu, breadcrumb, bottom navigation, command
 * menu and route guard all derive from the same route facts, so they cannot disagree.
 */

const normalize = (path: string) => (path.length > 1 ? path.replace(/\/+$/, '') : path) || '/'

/** No permission → anyone signed in; otherwise the key (or `*`) must be held. Loading or failed permissions open only permission-free pages. */
export function canOpen(meta: PageMeta, permissions: PermissionState): boolean {
  if (!meta.permission)
    return true
  return permissions.status === 'ready' && (permissions.keys.has('*') || permissions.keys.has(meta.permission))
}

function linkFor(path: string, facts: Map<string, PageMeta>, permissions: PermissionState, icon?: NavLink['icon']): NavLink | null {
  const meta = facts.get(normalize(path))
  if (!meta || !canOpen(meta, permissions))
    return null
  const link: NavLink = { label: meta.title ?? path, to: normalize(path) }
  const resolvedIcon = icon ?? meta.icon
  if (resolvedIcon)
    link.icon = resolvedIcon
  if (meta.permission)
    link.permission = meta.permission
  return link
}

const factMap = (facts: RouteFact[]) => new Map(facts.map(f => [normalize(f.path), f.meta]))

function resolveChild(child: NavOutlineChild, facts: Map<string, PageMeta>, permissions: PermissionState): NavLink | null {
  if (typeof child === 'string')
    return linkFor(child, facts, permissions)
  return canOpen({ permission: child.permission }, permissions) ? child : null
}

function resolveEntry(entry: NavOutlineEntry, facts: Map<string, PageMeta>, permissions: PermissionState): NavNode | null {
  if (typeof entry !== 'string' && 'children' in entry) {
    const children = entry.children.map(c => resolveChild(c, facts, permissions)).filter((l): l is NavLink => !!l)
    return children.length ? { label: entry.label, ...(entry.icon ? { icon: entry.icon } : {}), children } : null
  }
  return resolveChild(entry, facts, permissions)
}

/** The menu: outline order, unknown paths and forbidden pages dropped, then empty parents and empty groups. */
export function buildNav(outline: NavOutline, facts: RouteFact[], permissions: PermissionState): NavGroup[] {
  const map = factMap(facts)
  return outline
    .map(group => ({ label: group.label, items: group.items.map(e => resolveEntry(e, map, permissions)).filter((n): n is NavNode => !!n) }))
    .filter(group => group.items.length > 0)
}

/** Every link once, parents expanded, in menu order. */
export function flattenNav(groups: NavGroup[]): NavLink[] {
  const seen = new Set<string>()
  const out: NavLink[] = []
  for (const group of groups) {
    for (const node of group.items) {
      for (const link of isNavParent(node) ? node.children : [node]) {
        if (!seen.has(link.to)) {
          seen.add(link.to)
          out.push(link)
        }
      }
    }
  }
  return out
}

const isUnder = (path: string, base: string) => path === base || (base !== '/' && path.startsWith(`${base}/`))

/** The breadcrumb: the most specific page for `path`, then its `parent` chain to the root. Cycles stop. */
export function buildCrumbs(path: string, facts: RouteFact[]): Crumb[] {
  const target = normalize(path)
  const map = factMap(facts)
  const match = [...map.keys()].filter(p => isUnder(target, p)).sort((a, b) => b.length - a.length)[0]
  if (!match)
    return []
  const trail: Crumb[] = []
  const visited = new Set<string>()
  let current: string | undefined = match
  while (current && !visited.has(current)) {
    visited.add(current)
    const meta = map.get(current)
    if (!meta)
      break
    trail.unshift({ label: meta.title ?? current, to: current })
    current = meta.parent ? normalize(meta.parent) : undefined
  }
  // The current page is not a link; a detail page under `match` keeps the link to its list.
  if (match === target)
    delete trail.at(-1)!.to
  return trail
}

/** Phone bottom navigation: permitted `bottomNav` pages in outline order; past `max`, the last slot becomes "Lainnya". */
export function buildBottomNav(outline: NavOutline, facts: RouteFact[], permissions: PermissionState, max = 5): { items: NavLink[], overflow: NavLink[] } {
  const map = factMap(facts)
  const paths = outline.flatMap(g => g.items.flatMap(e => (typeof e === 'string' ? [e] : 'children' in e ? e.children.filter((c): c is string => typeof c === 'string') : [])))
  const links: NavLink[] = []
  for (const p of new Set(paths.map(normalize))) {
    if (!map.get(p)?.bottomNav)
      continue
    const link = linkFor(p, map, permissions)
    if (link)
      links.push(link)
  }
  const [items, overflow] = links.length > max ? [links.slice(0, max - 1), links.slice(max - 1)] : [links, []]
  // The island's labels are tiny; the "Lainnya" sheet has room for the full title.
  return { items: items.map(l => ({ ...l, label: map.get(l.to)?.shortTitle ?? l.label })), overflow }
}

/** The link that represents `path`: the longest internal prefix match. */
export function activeHref(path: string, links: NavLink[]): string | undefined {
  const target = normalize(path)
  return links
    .filter(l => !l.external && isUnder(target, normalize(l.to)))
    .sort((a, b) => b.to.length - a.to.length)[0]
    ?.to
}
