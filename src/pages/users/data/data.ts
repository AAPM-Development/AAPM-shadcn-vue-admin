import { AwardIcon, BadgeDollarSignIcon, HandshakeIcon, ShieldIcon } from '@lucide/vue'

import type { FacetedFilterOption } from '@/components/data-table'

import { toneOf } from '@/components/aapm/tone/tones'

import type { UserRole, UserStatus } from './schema'

export const callTypes: FacetedFilterOption<UserStatus>[] = ([
  {
    label: 'Aktif',
    value: 'active',
  },
  {
    label: 'Nonaktif',
    value: 'inactive',
  },
  {
    label: 'Diundang',
    value: 'invited',
  },
  {
    label: 'Ditangguhkan',
    value: 'suspended',
  },
] satisfies FacetedFilterOption<UserStatus>[]).map(o => ({ ...o, tone: toneOf('user', o.value) }))

export const userTypes: FacetedFilterOption<UserRole>[] = ([
  {
    label: 'Superadmin',
    value: 'superadmin',
    icon: BadgeDollarSignIcon,
  },
  {
    label: 'Admin',
    value: 'admin',
    icon: HandshakeIcon,
  },
  {
    label: 'Manajer',
    value: 'manager',
    icon: AwardIcon,
  },
  {
    label: 'Kasir',
    value: 'cashier',
    icon: ShieldIcon,
  },
] satisfies FacetedFilterOption<UserRole>[]).map(o => ({ ...o, tone: toneOf('role', o.value) }))
