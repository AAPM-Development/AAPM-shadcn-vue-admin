import type { NavOutline } from '@/design-system/contracts'

/**
 * Menu order and grouping (B2a). Each page declares its own title, icon, permission and parent in
 * its `<route>` meta; this file only decides which group a page sits in and in what order.
 * Inline links cover one entry of a dynamic route, a different menu label, or an external site.
 */
export const NAV_OUTLINE: NavOutline = [
  {
    label: 'Operasional',
    items: [
      '/dashboard',
      { label: 'Pembelian', icon: 'erpPurchase', children: [
        { label: 'Faktur pakan', children: [
          { label: 'Daftar', to: '/purchases/feed-invoices' },
          { label: 'Tambah', to: '/purchases/feed-invoices/add' },
        ] },
      ] },
      '/tasks',
      '/apps',
      '/users',
      '/ai-talk',
    ],
  },
  {
    label: 'Halaman',
    items: [
      { label: 'Autentikasi', icon: 'auth', children: ['/auth/sign-in', '/auth/sign-in-2', '/auth/sign-up', '/auth/forgot-password', '/auth/otp'] },
      { label: 'Halaman galat', icon: 'errors', children: [
        { label: '401 · Tidak berwenang', to: '/errors/401' },
        { label: '403 · Akses ditolak', to: '/errors/403' },
        { label: '404 · Tidak ditemukan', to: '/errors/404' },
        { label: '500 · Galat server', to: '/errors/500' },
        { label: '503 · Layanan sibuk', to: '/errors/503' },
        { label: 'Sedang dirawat', to: '/errors/maintenance' },
      ] },
    ],
  },
  {
    label: 'Sistem',
    items: [
      '/brand',
      { label: 'Pengaturan', icon: 'settings', children: [
        { label: 'Profil', to: '/settings', icon: 'profile' },
        '/settings/account',
        '/settings/appearance',
        '/settings/notifications',
        '/settings/display',
      ] },
      '/ui-kit',
      '/ui-kit/motion',
      '/billing',
      '/help-center',
      { label: 'Repositori sumber', to: 'https://github.com/AAPM-Development/AAPM-shadcn-vue-admin', icon: 'external', external: true },
    ],
  },
]
