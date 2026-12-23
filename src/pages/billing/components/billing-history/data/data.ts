import { CircleDashedIcon, CircleSlashIcon, ClockAlertIcon, HandCoinsIcon } from '@lucide/vue'

export const plans = [
  { value: 'Free', label: 'Gratis' },
  { value: 'Small Business', label: 'Usaha kecil' },
  { value: 'Enterprise', label: 'Enterprise' },
]

export const statuses = [
  { value: 'paid', label: 'Lunas', icon: HandCoinsIcon },
  { value: 'unpaid', label: 'Belum dibayar', icon: CircleDashedIcon },
  { value: 'overdue', label: 'Lewat tempo', icon: ClockAlertIcon },
  { value: 'cancelled', label: 'Dibatalkan', icon: CircleSlashIcon },
]

export type PayState = 'paid' | 'unpaid' | 'overdue' | 'cancelled'
