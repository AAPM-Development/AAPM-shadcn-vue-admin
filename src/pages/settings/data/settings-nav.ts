import type { TwoColAsideNavItem } from '@/components/global-layout/types'

import { ICONS } from '@/components/aapm/icon/registry'

/** Settings sections for the aside on the settings pages (the sidebar lists them from route meta). */
export const settingsNavItems: TwoColAsideNavItem[] = [
  { title: 'Profil', url: '/settings', icon: ICONS.profile },
  { title: 'Akun', url: '/settings/account', icon: ICONS.account },
  { title: 'Tampilan', url: '/settings/appearance', icon: ICONS.appearance },
  { title: 'Notifikasi', url: '/settings/notifications', icon: ICONS.notification },
  { title: 'Layar', url: '/settings/display', icon: ICONS.display },
]
