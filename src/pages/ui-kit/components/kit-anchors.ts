/**
 * Which /ui-kit tab holds each demo anchor, so `/ui-kit#<anchor>` links (the capability matrix,
 * docs) open the right tab and scroll to the section. Reka unmounts inactive tab content, so an
 * anchor only exists in the DOM once its tab is active. capabilities.test.ts proves the map.
 */
export const KIT_TABS = ['kontrol', 'navigasi', 'shell', 'data', 'erp', 'siklus', 'identitas', 'kapabilitas'] as const
export type KitTab = (typeof KIT_TABS)[number]

/** Deep links for the cross-stack documentation, outside the ERP gallery tabs. */
export const KIT_WEB_ANCHOR_FILES: Readonly<Record<string, string>> = {
  'lintas-stack': 'kit-web-docs.vue',
  'ekspor-token': 'kit-web-docs.vue',
}

/** The kit components each tab renders (ui-kit/index.vue). */
export const KIT_TAB_FILES: Record<KitTab, string[]> = {
  kontrol: ['kit-controls.vue'],
  navigasi: ['kit-overlays.vue'],
  shell: ['kit-navigation.vue'],
  data: ['kit-tones.vue', 'kit-data.vue', 'kit-charts.vue'],
  erp: ['kit-erp.vue', 'kit-correction-flow.vue'],
  siklus: ['kit-lifecycle.vue'],
  identitas: ['kit-identity.vue'],
  kapabilitas: ['kit-capabilities.vue'],
}

export const KIT_ANCHOR_TAB: Record<string, KitTab> = {
  'aksi': 'kontrol',
  'input': 'kontrol',
  'pemilih': 'kontrol',
  'ikon-beranimasi': 'kontrol',
  'navigasi': 'navigasi',
  'overlay': 'navigasi',
  'menu': 'navigasi',
  'umpan-balik': 'navigasi',
  'shell': 'shell',
  'navigasi-izin': 'shell',
  'konteks': 'shell',
  'remah-roti': 'shell',
  'header-halaman': 'shell',
  'bagian-halaman': 'shell',
  'tab-rute': 'shell',
  'navigasi-bawah': 'shell',
  'lingkup': 'shell',
  'menu-header': 'shell',
  'autentikasi': 'shell',
  'kepadatan': 'shell',
  'warna-kategori': 'data',
  'status-semantik': 'data',
  'freshness': 'data',
  'brand-token': 'data',
  'tabel': 'data',
  'visual': 'data',
  'grafik': 'data',
  'dokumen': 'erp',
  'persetujuan': 'erp',
  'stok': 'erp',
  'jurnal': 'erp',
  'status': 'erp',
  'alur-koreksi': 'erp',
  'kesiapan': 'siklus',
  'aksi-beralasan': 'siklus',
  'keputusan': 'siklus',
  'koreksi': 'siklus',
  'progres': 'siklus',
  'revisi': 'siklus',
  'aktivitas': 'siklus',
  'ringkasan': 'siklus',
  'terkait': 'siklus',
  'entitas-360': 'siklus',
  'delegasi': 'siklus',
  'fitur': 'siklus',
  'perusahaan': 'identitas',
  'mfa': 'identitas',
  'sesi': 'identitas',
  'tanpa-akses': 'identitas',
  'kapabilitas': 'kapabilitas',
}
