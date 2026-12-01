# B2a Navigation & Context Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the app shell into AAPM UI components driven by route meta, permissions and a company → site context.

**Architecture:** Contracts in `src/design-system/contracts/navigation.ts`; pure builders in `src/lib/navigation.ts`; components in `src/components/aapm/shell/` read a `ShellState` injected by the app-side `provideAppShell()`, which combines route meta, the outline, the access store and the context store.

**Tech Stack:** Vue 3.5, vue-router 5 file routes (`<route lang="yaml">` meta), Pinia, shadcn-vue/Reka, Tailwind 4, vitest + happy-dom.

**Spec:** `docs/superpowers/specs/2026-11-06-aapm-vue-ds-b2a-navigation-design.md`

## Global Constraints

- Never modify `src/components/ui/**`. Tokens and semantic states only; no literal brand hex.
- The layer (`src/design-system`, `src/components/aapm`, `src/lib`, `src/assets/tokens`, `src/assets/motion`) never imports `@/pages|stores|router|services|layouts`.
- UI copy in Indonesian (id-ID). Text buttons in the layer use `wrapButtonClass`.
- Commands: `npx -y pnpm@11.28.8 test:run`, `build`, `lint:fix` (then `git checkout -- .github/copilot-instructions.md README.md`), `capabilities:doc`; `npx vue-tsc --noEmit -p tsconfig.app.json`.
- Keep a `// @vitest-environment happy-dom` docblock on line 1 followed by a blank line.

## Review Focus

1. **A protected page reachable some other way.** Command menu, bottom nav, breadcrumb links and direct URLs must all respect `canOpen`. Test: `command menu lists only permitted pages` (Task 8) and `guard redirects a forbidden path to 403` (Task 4).
2. **Stale or removed context.** A persisted site that no longer exists falls back without crashing. Test: `active pair that no longer exists falls back and persists` (Task 4).
3. **Unsaved work lost by navigation.** SafeBack and the context switch ask first when dirty. Tests: `safe back asks before leaving a dirty page` (Task 5), `switching context asks when dirty` (Task 8).
4. **Bottom nav covering inputs or content.** Hidden while the keyboard is open; main gets matching padding. Test: `hides while the on-screen keyboard is open` (Task 7).
5. **Long labels at 320 px.** Menus wrap, header labels truncate with `title`. Covered by the Task 10 layout audit with `longword` stress.

---

### Task 1: Navigation contracts

**Files:** create `src/design-system/contracts/navigation.ts`, modify `contracts/index.ts`, modify `src/types/vue-router-meta.d.ts`; test `contracts/__tests__/navigation.test.ts`.
**Produces:** `NavLink`, `NavParent`, `NavNode`, `NavGroup`, `PageMeta`, `RouteFact`, `NavOutline`, `Crumb`, `Site`, `Company`, `ContextScope`, `ActiveContext`, `PermissionState`, `PageAction`, `NotificationItem`, `Density`, `DENSITY_LABEL`, `isNavParent`.

- [ ] Test `labels every density` (auto Otomatis, comfortable Nyaman, compact Ringkas, dense Padat) and `isNavParent distinguishes parents`. RED → implement → GREEN.

### Task 2: Builders

**Files:** create `src/lib/navigation.ts`; test `src/lib/__tests__/navigation.test.ts`.
**Produces:** `canOpen(meta, permissions): boolean`, `buildNav(outline, facts, permissions): NavGroup[]`, `buildCrumbs(path, facts): Crumb[]`, `buildBottomNav(outline, facts, permissions, max = 5): { items: NavLink[], overflow: NavLink[] }`, `flattenNav(groups): NavLink[]`, `activeHref(path, links): string | undefined`.

- [ ] Tests: `canOpen honours wildcard, key, loading and error`; `buildNav drops forbidden items, empty parents and empty groups`; `buildNav ignores unknown outline paths and keeps external links`; `buildCrumbs follows parents to the root and stops on cycles`; `buildCrumbs matches the longest prefix for detail routes`; `buildBottomNav keeps outline order and overflows past max`; `activeHref picks the longest matching prefix`.

### Task 3: Shell state, unsaved guard, density

**Files:** create `src/components/aapm/shell/shell-state.ts`, `use-unsaved-guard.ts`, `use-density.ts`; tests `shell/__tests__/state.test.ts`.
**Produces:** `SHELL_KEY`, `ShellState { nav, crumbs, bottomNav, context, permissions, user, notifications, path, setContext, retryPermissions, reload }`, `useShell()`, `provideShellState(state)`; `createUnsavedGuard()` → `{ register(dirty), isDirty, request(), confirmDiscard(): Promise<boolean>, resolve(ok) }`, `UNSAVED_KEY`, `useUnsavedGuard()`; `useDensity(storage?)` → `{ density, setDensity }` writing `data-density` on `<html>`.

- [ ] Tests: `useShell throws outside a shell`; `confirmDiscard resolves true at once when nothing is dirty`; `confirmDiscard waits for the dialog answer when dirty`; `density sets and clears data-density and persists`.

### Task 4: App wiring — stores, outline, meta, guard, provider

**Files:** create `src/stores/access.ts`, `src/stores/context.ts`, `src/router/nav-outline.ts`, `src/router/route-facts.ts`, `src/router/guard/permission-guard.ts`, `src/composables/use-app-shell.ts`; modify `router/guard/index.ts`, every page `<route>` block in the outline; tests `src/stores/__tests__/context.test.ts`, `src/router/__tests__/permission-guard.test.ts`.

- [ ] Tests: `active pair that no longer exists falls back and persists`; `setActive broadcasts and a foreign change raises the banner flag`; `guard redirects a forbidden path to 403`; `guard lets permitted and permission-free paths through`; `every outline path is a real route with a title`.

### Task 5: Sidebar, context, breadcrumbs

**Files:** `shell/ShellSidebar.vue`, `ContextSwitcher.vue`, `ContextBanner.vue`, `AppBreadcrumbs.vue`, `SafeBack.vue`; test `shell/__tests__/navigation.test.ts`.

- [ ] Tests: `sidebar renders groups and marks the active item`; `sidebar shows skeleton while loading and a retry on error`; `sidebar empty state`; `switcher lists companies and sites and emits change`; `single company and site renders a static label`; `banner offers reload`; `crumbs render with the last crumb as page`; `safe back goes to the parent crumb`; `safe back asks before leaving a dirty page`.

### Task 6: Page header, section nav, route tabs

**Files:** `shell/PageHeader.vue`, `SectionNav.vue`, `RouteTabs.vue`; test `shell/__tests__/page.test.ts`.

- [ ] Tests: `page header shows title, state and emits action intents`; `secondary actions move to the overflow menu`; `section nav marks the visible section and scrolls on click`; `route tabs follow ?tab= and fall back to the first tab`.

### Task 7: Bottom nav, scope picker, menus, auth shell, density control

**Files:** `shell/BottomNav.vue`, `ScopePicker.vue`, `ProfileMenu.vue`, `NotificationPanel.vue`, `AuthShell.vue`, `DensityControl.vue`; test `shell/__tests__/widgets.test.ts`.

- [ ] Tests: `bottom nav marks the current page and overflows into Lainnya`; `hides while the on-screen keyboard is open`; `scope picker checks, indeterminates and toggles all`; `notification panel counts unread, empties and emits`; `profile menu emits intents`; `density control sets the density`.

### Task 8: AppShell and migration

**Files:** `shell/AppShell.vue`; modify `layouts/default.vue`, `components/command-menu-panel/command-to-page.vue`, `pages/auth/sign-in-2.vue` (+ `sign-in-split.vue`); remove `components/app-sidebar/**`, `constants/sidebar-data.ts`, `lib/breadcrumbs.ts` (+ test), `components/aapm/app-breadcrumbs.vue` once unused; test `shell/__tests__/app-shell.test.ts`, `components/command-menu-panel/__tests__/command-to-page.test.ts`.

- [ ] Tests: `shell renders skip link, landmarks and bottom padding`; `switching context asks when dirty`; `command menu lists only permitted pages`.

### Task 9: /ui-kit tab, registry, docs

**Files:** create `pages/ui-kit/components/kit-navigation.vue`; modify `kit-anchors.ts`, `index.vue`, `design-system/capabilities.ts`, `__tests__/capabilities.test.ts`, `docs/design-system/README.md`; test `pages/ui-kit/components/__tests__/kit-navigation.test.ts`.

- [ ] Tests: `B2a rows are delivered`; `role switch re-filters the demo menu`.

### Task 10: Verification

- [ ] lint:fix, full suite, vue-tsc, build; layout audit in the pane (320/375/1280 × light/dark + longword) on the shell and the new tab; keyboard walkthrough; final review on opus and one fix pass.
