import { ArrowDownIcon, ArrowRightIcon, ArrowUpIcon, CircleCheckIcon, CircleHelpIcon, CircleIcon, CirclePlusIcon, TimerOffIcon } from '@lucide/vue'

import { toneOf } from '@/components/aapm/tone/tones'

export const labels = [
  {
    value: 'bug',
    label: 'Galat',
  },
  {
    value: 'feature',
    label: 'Fitur',
  },
  {
    value: 'documentation',
    label: 'Dokumentasi',
  },
]

export const statuses = [
  {
    value: 'backlog',
    label: 'Antrean',
    icon: CircleHelpIcon,
  },
  {
    value: 'todo',
    label: 'Akan dikerjakan',
    icon: CircleIcon,
  },
  {
    value: 'in progress',
    label: 'Sedang dikerjakan',
    icon: TimerOffIcon,
  },
  {
    value: 'done',
    label: 'Selesai',
    icon: CircleCheckIcon,
  },
  {
    value: 'canceled',
    label: 'Dibatalkan',
    icon: CirclePlusIcon,
  },
].map(s => ({ ...s, tone: toneOf('task', s.value) }))

export const priorities = [
  {
    value: 'low',
    label: 'Rendah',
    icon: ArrowDownIcon,
  },
  {
    value: 'medium',
    label: 'Sedang',
    icon: ArrowRightIcon,
  },
  {
    value: 'high',
    label: 'Tinggi',
    icon: ArrowUpIcon,
  },
].map(p => ({ ...p, tone: toneOf('priority', p.value) }))
