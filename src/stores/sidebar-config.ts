import { defineStore } from 'pinia'
import { shallowRef } from 'vue'

export type NavigationMode = 'collapsible' | 'vercel'
/** Dark beside a light page (the ERP's look), or following the theme of the page. */
export type SidebarTone = 'dark' | 'theme'

/**
 * Sidebar configuration store
 * The user's own choices for the menu, kept on this device.
 */
export const useSidebarConfigStore = defineStore(
  'sidebar-config',
  () => {
    const navigationMode = shallowRef<NavigationMode>('collapsible')
    const tone = shallowRef<SidebarTone>('dark')

    function setNavigationMode(mode: NavigationMode) {
      navigationMode.value = mode
    }
    function setTone(next: SidebarTone) {
      tone.value = next
    }

    return {
      navigationMode,
      setNavigationMode,
      tone,
      setTone,
    }
  },
  {
    persist: {
      storage: typeof localStorage !== 'undefined' ? localStorage : undefined,
    },
  },
)
