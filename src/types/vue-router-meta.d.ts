import type { PageMeta } from '@/design-system/contracts'

import 'vue-router'

export {}

declare module 'vue-router' {
  interface RouteMeta extends PageMeta {
    // if true, need user login
    auth?: boolean
    // sign-in pages: the brand ribbon (default) or the two-column brand panel
    authVariant?: 'ribbon' | 'panel'
  }
}
