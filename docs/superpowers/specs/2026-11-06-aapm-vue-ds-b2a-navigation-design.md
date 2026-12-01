# AAPM UI (Vue) — B2a Navigation & Context

|             |                                                                                                                                                                           |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sub-project | B2a of B2 (B2b lifecycle is merged; B2c data, forms & reports comes next)                                                                                                 |
| Depends on  | B1 foundation (tokens, states, capability registry, boundary rule), B2b (`ReasonedAction`)                                                                                |
| Status      | Design approved section by section (1 architecture, 2 components); sections 3–4 decided by the implementer on the user's instruction to proceed without further questions |

## Intent

Turn the app shell of the AAPM internal app (PT Agung Abadi Putra Mandiri) into AAPM UI components so every ERP page gets the same, trustworthy frame: where am I (company → site, breadcrumb, page title), where can I go (only what my role may open), and how do I get back safely. Field staff (gudang, kandang) use phones daily; managers and others check occasionally.

Decisions from the user:

- Context has two levels: **company → site**. Tenant stays hidden while there is one group.
- Navigation **hides** what the user may not open; empty groups disappear; a typed URL lands on the 403 "Tanpa akses" screen.
- Mobile is first-class for field staff: a safe-area **bottom navigation** with each role's own destinations.
- Approach **A — contracts + route meta**: pages declare their own facts in route meta; one outline orders the menu; pure builders turn routes + outline + permissions into contracts; the layer never imports the router or stores.

## Architecture

1. **Contracts** — `src/design-system/contracts/navigation.ts` (re-exported from `contracts/index.ts`):
   - `NavLink { label, to, icon?: IconName, permission?, badge?, external? }`, `NavNode = NavLink | { label, icon?, children: NavLink[] }`, `NavGroup { label, items: NavNode[] }`.
   - `PageMeta { title?, permission?, parent?, bottomNav?, icon? }` — the shape of a route's `meta` (also augments `vue-router` `RouteMeta`).
   - `RouteFact { path, meta: PageMeta }` — what the builders read; app code maps router records to it.
   - `NavOutline = { label, items: (string | { label, icon?, children: string[] } | NavLink)[] }[]` — group order and membership by route path; external links inline.
   - `Crumb { label, to? }`.
   - `Site { id, name, detail? }`, `Company { id, name, sites: Site[] }`, `ContextScope { companies, active: { companyId, siteId } }`.
   - `PermissionState = { status: 'loading' } | { status: 'ready', keys: ReadonlySet<string> } | { status: 'error', message }`. The key `*` grants everything.
   - `PageAction { label, intent, icon?, availability?: ActionAvailability, primary? }`.
   - `NotificationItem { id, title, body?, at, read, to?, state?: SemanticState }`.
   - `Density = 'auto' | 'comfortable' | 'compact' | 'dense'`, `DENSITY_LABEL`.
2. **Pure builders** — `src/lib/navigation.ts`, data in, data out:
   - `canOpen(meta, permissions)`: no `permission` → true; `ready` and the key (or `*`) present → true; otherwise false. `loading`/`error` → only permission-free pages.
   - `buildNav(outline, facts, permissions): NavGroup[]` — resolves outline paths to facts (label = `meta.title`, icon = outline icon ?? `meta.icon`), drops unknown paths, items the user cannot open, parents left without children, and groups left empty.
   - `buildCrumbs(path, facts): Crumb[]` — matches the most specific fact (exact path, else the longest prefix), then follows `meta.parent` (a path) to the root; cycles stop; the last crumb has no `to`.
   - `buildBottomNav(outline, facts, permissions, max = 5)` — permitted facts with `bottomNav: true` in outline order; when more than `max`, the first `max - 1` plus an overflow list.
3. **App side** — `src/router/`, `src/stores/`, `src/layouts/`:
   - Pages declare `meta` in their existing `<route lang="yaml">` block (title, permission, parent, bottomNav).
   - `src/router/nav-outline.ts` orders the menu (replaces `constants/sidebar-data.ts`).
   - `src/stores/access.ts` (demo: user, role, permission keys; default role "Admin" holds `*`) and `src/stores/context.ts` (demo companies/sites, active pair persisted in `localStorage`, broadcast on `BroadcastChannel('aapm:context')`).
   - `src/composables/use-app-shell.ts` → `provideAppShell()` computes nav, crumbs, bottom nav, context and permissions from the router + stores and provides a `ShellState` through the layer's `SHELL_KEY`.
   - A permission guard (`router/guard/permission-guard.ts`) uses `canOpen` and redirects to `/errors/403?from=<path>`.

The layer reads `ShellState` with `useShell()` (inject). Menu, breadcrumb, title, command menu and guard all derive from the same facts, so they cannot disagree.

## Components — `src/components/aapm/shell/`

| Component                                  | Row        | Behaviour                                                                                                                                                                                                                                                                                      |
| ------------------------------------------ | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AppShell.vue`                             | UI-FND-001 | Sidebar + sticky header + main; "Lewati ke konten" skip link; `scroll-padding-top` = header height; bottom nav below `md` with matching bottom padding; renders the unsaved-changes dialog and the cross-tab context banner. Slots: `header-end`, default.                                     |
| `ShellSidebar.vue`                         | UI-FND-002 | Renders `NavGroup[]` with shadcn sidebar primitives; active item from the current path (longest prefix); its parent opens; collapses to icons with tooltips; `loading` → skeleton rows; `error` → inline notice with "Coba lagi"; no items → "Belum ada menu untuk peran Anda."                |
| `ContextSwitcher.vue`                      | UI-FND-004 | Company → site in one menu; search field when there are more than 7 sites; one company with one site → a static label (no menu); emits `change({ companyId, siteId })`. `ContextBanner.vue` shows "Konteks diubah di tab lain" + "Muat ulang".                                                 |
| `AppBreadcrumbs.vue`, `SafeBack.vue`       | UI-FND-005 | Crumbs from the shell; long labels truncate with the full label in `title`; "Kembali" goes to the parent crumb (never `history.back()`), asking first when the page is dirty.                                                                                                                  |
| `PageHeader.vue`                           | UI-FND-006 | Title, description, optional `StateChip`, actions as `ReasonedAction`s: one primary visible, the rest visible on `sm`+ and in an overflow menu below; emits `action(intent)`; wraps at 320 px.                                                                                                 |
| `SectionNav.vue`                           | UI-FND-003 | `{ id, label }[]`; scrollspy via `IntersectionObserver`; desktop rail, phone chip strip (scrolls inside itself); click scrolls with `scrollToAnchorWhenStable` and replaces the hash.                                                                                                          |
| `RouteTabs.vue`                            | UI-FND-008 | Tabs synced to `?tab=` (default) — back/forward switch tabs, a shared link opens the right tab, an unknown value falls back to the first tab with `replace`.                                                                                                                                   |
| `BottomNav.vue`                            | UI-FND-013 | ≤ 5 slots, overflow as "Lainnya" opening a sheet; `env(safe-area-inset-bottom)`; targets ≥ 44 px; hides while the on-screen keyboard is open (`visualViewport` shrinks by > 150 px); `aria-current="page"`.                                                                                    |
| `ScopePicker.vue`                          | UI-FND-014 | Multi-select sites grouped by company (`v-model: string[]` of site ids); a company checkbox is checked when all its sites are, indeterminate when some are; "Semua lokasi" toggles everything; summary label ("3 lokasi · 2 perusahaan").                                                      |
| `ProfileMenu.vue`, `NotificationPanel.vue` | UI-FND-007 | Profile: name, email, role, items as intents (`profile`, `settings`, `sign-out`). Notifications: unread count badge, list with relative id-ID time, empty state "Belum ada notifikasi.", emits `open(item)`, `markRead(id)`, `markAllRead`. Inbox semantics (PC13) stay in B4.                 |
| `AuthShell.vue`                            | UI-FND-010 | The two-column sign-in layout moved from `pages/auth/components/sign-in-split.vue` into the layer with `brand` and default slots; the animated green panel is unchanged.                                                                                                                       |
| `DensityControl.vue` + `use-density.ts`    | UI-FND-011 | `auto` keeps today's short-screen compaction; `comfortable` / `compact` / `dense` set `data-density` on `<html>`, which overrides `--spacing` (and the KPI sizes) in `assets/adaptive-density.css`; dense never shrinks targets below 24 px; the choice is saved in `localStorage` (app side). |

Shared: `shell-state.ts` (`SHELL_KEY`, `ShellState`, `useShell()`), `use-unsaved-guard.ts` (pages register a dirty ref; `confirmDiscard()` resolves after the shell's dialog — "Perubahan belum disimpan" / "Tinggalkan" / "Tetap di sini"; `SafeBack` and the context switch call it).

## Edge cases and states

- **Permissions loading:** sidebar skeleton (never the full menu first, then a shrink); the guard lets permission-free pages through and waits for nothing — the template's demo store is ready synchronously.
- **Permissions failed:** only permission-free items, an inline "Menu belum lengkap — Coba lagi" notice; protected URLs go to 403.
- **Forbidden URL:** `/errors/403?from=…`; the 403 screen offers "Kembali ke beranda".
- **Context:** one company + one site → static label; an active pair that no longer exists (site removed) falls back to the company's first site, then the first company, and persists the fallback. Switching asks first when a page is dirty. Another tab's switch never changes this tab silently — it shows the banner.
- **Long names:** companies, sites, crumbs and menu labels wrap in menus and truncate with `title` in the header bar.
- **Bottom nav:** never covers inputs (hidden with the keyboard), never covers content (main has matching padding), honours safe-area.
- **Keyboard and screen readers:** skip link first in tab order; `nav` landmarks are labelled ("Menu utama", "Navigasi bawah", "Remah roti", "Bagian halaman"); `aria-current="page"` on active items; menus are Reka menus (arrow keys, Esc returns focus).
- **Reduced motion:** no slide animations for the banner, sheet or tabs.

## Migration

- `layouts/default.vue` renders `AppShell` inside `provideAppShell()`; theme and language controls go in the `header-end` slot.
- `components/app-sidebar/**`, `constants/sidebar-data.ts`, `lib/breadcrumbs.ts` and `components/aapm/app-breadcrumbs.vue` are replaced and removed once nothing imports them.
- The command menu lists `buildNav` output, so it never offers a page the user cannot open.
- `pages/auth/sign-in-2.vue` uses `AuthShell`.

## Testing and acceptance

- Unit: every builder (including cycles, prefixes, unknown outline paths, wildcard, loading/error), `useUnsavedGuard`, `useDensity`, the context store fallback and broadcast, each component's states.
- Router integration: a memory-history router with the permission guard redirects a forbidden path to 403 and lets a permitted one through.
- `/ui-kit` tab **"Navigasi & konteks"** demoing every component, including a role switcher (Admin / Manajer / Staf gudang) that re-filters the demo sidebar and bottom nav live.
- Registry: UI-FND-001…008, 010, 011, 013, 014 → `ada` with their components and demo anchors; `capabilities:doc` regenerated; README "Navigation & context" section.
- Layout audit in the pane at 320 / 375 / 1280, light and dark, with `longword` stress: 0 blocker/major on the new surfaces. Keyboard walkthrough of the shell.
- Boundary test stays green: nothing under `src/components/aapm/**` or `src/lib/**` imports the router, stores, pages, services or layouts.

## Out of scope

Real auth and permission APIs, the tenant level, notification inbox semantics (PC13, B4), form rows UI-FRM-001/002/004/006 (B2c), data and report rows (B2c), command palette redesign beyond permission filtering.
