import { defineStore } from 'pinia'

import type { NotificationItem } from '@/design-system/contracts'

/** Demo notifications for the shell's panel (B2a). The real inbox — delivery, rules, retention — is PC13 (B4). */
const T0 = Date.now()
const minutes = (m: number) => T0 - m * 60_000

export const useNotificationStore = defineStore('aapm-notifications', () => {
  const items = shallowRef<NotificationItem[]>([
    { id: 'n1', title: 'Koreksi GRN-DEMO-002 menunggu persetujuan', body: 'Kuantitas baris 2 · diajukan Pengguna B', at: minutes(4), read: false, to: '/ui-kit#alur-koreksi', state: 'work.pending_review' },
    { id: 'n2', title: 'Penimbangan jagung giling tertunda', body: 'Timbangan gudang pakan belum tersinkron', at: minutes(38), read: false, state: 'freshness.sync_failed' },
    { id: 'n3', title: 'Jurnal stok Oktober diposting', at: minutes(60 * 26), read: true, state: 'work.completed' },
  ])

  function markRead(id: string) {
    items.value = items.value.map(n => (n.id === id ? { ...n, read: true } : n))
  }

  function markAllRead() {
    items.value = items.value.map(n => ({ ...n, read: true }))
  }

  return { items, markRead, markAllRead }
})
