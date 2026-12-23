import type { Component, InjectionKey, Ref } from 'vue'

import { getCurrentInstance, inject, onScopeDispose, provide, shallowRef } from 'vue'

export { activeHref } from '@/lib/nav-match'

/** One page in the menu. `icon` is a component, or anything the `icon` slot of NavTree knows how to draw. */
export interface NavTreeLink {
  label: string
  to: string
  icon?: unknown
  badge?: string
  /** Opens outside the app, in a new tab. */
  external?: boolean
}

/** A group; groups may hold groups. */
export interface NavTreeParent {
  label: string
  icon?: unknown
  children: NavTreeNode[]
}

export type NavTreeNode = NavTreeLink | NavTreeParent

export interface NavTreeGroup {
  label?: string
  items: NavTreeNode[]
}

export const isParent = (node: NavTreeNode): node is NavTreeParent => 'children' in node

export function navLinks(nodes: NavTreeNode[]): NavTreeLink[] {
  return nodes.flatMap(node => (isParent(node) ? navLinks(node.children) : [node]))
}

export const holdsPage = (node: NavTreeNode, current?: string) => current !== undefined && navLinks([node]).some(link => link.to === current)

/**
 * How a link is drawn. An app with a router has registered its link component, so a menu entry uses that; without a router it is
 * a plain `<a href>`. Nothing to configure in either case.
 */
export function useAppLink(): { is: Component | 'a', to: (path: string) => Record<string, string> } {
  const router = getCurrentInstance()?.appContext.components.RouterLink
  return router ? { is: router, to: path => ({ to: path }) } : { is: 'a', to: path => ({ href: path }) }
}

/* ---------- Flyouts of the icon rail ---------- */

interface FlyoutLevel {
  /** The one open flyout of this level: opening another closes it. */
  open: Ref<symbol | null>
  /** The pointer is over this level or one that came out of it. */
  stay: () => void
  leave: () => void
}

const LEVEL: InjectionKey<FlyoutLevel> = Symbol('aapm-nav-flyout')
const OPEN_MS = 90
const CLOSE_MS = 220

/** The first level: the rail itself. Call once in the menu. */
export function provideFlyouts() {
  const open = shallowRef<symbol | null>(null)
  provide(LEVEL, { open, stay: () => {}, leave: () => {} })
  return { close: () => (open.value = null) }
}

/**
 * One flyout: opens under the pointer after a moment, or at once by click and keyboard. It never takes the focus when the pointer
 * opened it, so passing over the rail does not interrupt someone who is typing in a form.
 */
export function useFlyout() {
  const id = Symbol('flyout')
  const level = inject(LEVEL)!
  const children = shallowRef<symbol | null>(null)
  const byPointer = shallowRef(false)
  let timer: ReturnType<typeof setTimeout> | undefined

  const isOpen = () => level.open.value === id
  const set = (open: boolean) => {
    clearTimeout(timer)
    if (open)
      level.open.value = id
    else if (isOpen())
      level.open.value = null
  }
  function stay() {
    clearTimeout(timer)
    level.stay()
  }
  function leave() {
    clearTimeout(timer)
    timer = setTimeout(set, CLOSE_MS, false)
    level.leave()
  }

  provide(LEVEL, { open: children, stay, leave })
  onScopeDispose(() => clearTimeout(timer))

  return {
    isOpen,
    byPointer,
    onTriggerEnter(event: PointerEvent) {
      if (event.pointerType !== 'mouse')
        return
      stay()
      if (isOpen())
        return
      timer = setTimeout(() => {
        byPointer.value = true
        set(true)
      }, level.open.value ? OPEN_MS / 2 : OPEN_MS)
    },
    onEnter: (event: PointerEvent) => event.pointerType === 'mouse' && stay(),
    onLeave: (event: PointerEvent) => event.pointerType === 'mouse' && leave(),
    /** From the trigger, the keyboard, Escape or a click outside. */
    set(open: boolean) {
      byPointer.value = false
      set(open)
    },
  }
}
