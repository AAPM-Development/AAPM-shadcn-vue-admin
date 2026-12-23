/**
 * Navigation & context contracts (B2a, spec 2026-11-06-aapm-vue-ds-b2a-navigation-design.md).
 * The shell renders these; the app builds them from route meta, the nav outline, the user's
 * permission keys and the active company → site. Nothing here knows the router or a store.
 */
import type { IconName } from '@/components/aapm/icon/registry'
import type { SemanticState } from '@/design-system/states'

import type { ActionAvailability } from './lifecycle'

export interface NavLink {
  label: string
  to: string
  icon?: IconName
  /** Permission key the user needs; absent means anyone signed in may open it. */
  permission?: string
  badge?: string
  /** Opens outside the app (new tab); never matched as the current page. */
  external?: boolean
}

/** A group in the menu. Groups may hold groups: Pembelian › Faktur pakan › Daftar. */
export interface NavParent {
  label: string
  icon?: IconName
  children: NavNode[]
}

export type NavNode = NavLink | NavParent

export interface NavGroup {
  label: string
  items: NavNode[]
}

export const isNavParent = (node: NavNode): node is NavParent => 'children' in node

/** The facts a page declares about itself in its `<route>` meta block. */
export interface PageMeta {
  title?: string
  /** Short label for the phone bottom navigation (e.g. "Ringkasan" for "Ringkasan farm"). */
  shortTitle?: string
  permission?: string
  /** Path of the parent page, for the breadcrumb and the safe "Kembali". */
  parent?: string
  /** Offer this page in the phone bottom navigation. */
  bottomNav?: boolean
  /** A page to fill in (add, edit): the menu steps back to its icon rail while it is open. */
  focus?: boolean
  icon?: IconName
}

/** A route as the builders see it: its path and its meta. */
export interface RouteFact {
  path: string
  meta: PageMeta
}

/**
 * Menu order and grouping by route path. A path takes its label from the route's meta; a link
 * written inline (external links, one entry of a dynamic route, a different menu label) is kept
 * as written and filtered by its own `permission`.
 */
export type NavOutlineChild = string | NavLink
export interface NavOutlineParent {
  label: string
  icon?: IconName
  children: NavOutlineEntry[]
}
export type NavOutlineEntry = NavOutlineChild | NavOutlineParent
export type NavOutline = { label: string, items: NavOutlineEntry[] }[]

export interface Crumb {
  label: string
  /** Absent on the current page. */
  to?: string
}

export interface Site {
  id: string
  name: string
  /** Short description, e.g. "Mixing & gudang pakan". */
  detail?: string
}

export interface Company {
  id: string
  name: string
  sites: Site[]
}

export interface ActiveContext {
  companyId: string
  siteId: string
}

export interface ContextScope {
  companies: Company[]
  active: ActiveContext
}

export type PermissionState
  = | { status: 'loading' }
    | { status: 'ready', keys: ReadonlySet<string> }
    | { status: 'error', message: string }

export interface PageAction {
  label: string
  intent: string
  icon?: IconName
  availability?: ActionAvailability
  /** The one action shown as the primary button. */
  primary?: boolean
}

export interface NotificationItem {
  id: string
  title: string
  body?: string
  at: number | Date
  read: boolean
  to?: string
  state?: SemanticState
}

export type Density = 'auto' | 'comfortable' | 'compact' | 'dense'

export const DENSITY_LABEL: Record<Density, string> = {
  auto: 'Otomatis',
  comfortable: 'Nyaman',
  compact: 'Ringkas',
  dense: 'Padat',
}
