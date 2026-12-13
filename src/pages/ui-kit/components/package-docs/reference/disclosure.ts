import type { ApiRow, ComponentFamily, KeyRow } from './types'

import { BUTTON_KEYS, CLASS_PROP, elementProps } from './types'

const FOCUSABLE_PANEL: KeyRow[] = [
  ['Tab', 'Pindahkan fokus ke kontrol berikutnya dalam panel, bila ada.'],
  ['Shift + Tab', 'Pindahkan fokus ke kontrol sebelumnya.'],
]

const DIALOG_KEYS: KeyRow[] = [
  ['Tab / Shift + Tab', 'Jelajahi kontrol. Saat modal aktif, fokus tetap berada di dalam dialog.'],
  ['Escape', 'Tutup dialog dan kembalikan fokus ke pemicunya secara default.'],
]

const DIALOG_CONTENT_PROPS: ApiRow[] = [
  ['forceMount', 'boolean', 'Pertahankan content di DOM untuk kebutuhan transisi kustom.', 'false'],
  ['disableOutsidePointerEvents', 'boolean', 'Blokir interaksi pointer di luar content.', 'Mengikuti modal'],
  ...elementProps('div'),
  CLASS_PROP,
]

const DIALOG_CONTENT_EVENTS: ApiRow[] = [
  ['openAutoFocus', 'Event', 'Sebelum fokus otomatis masuk ke dialog. Dapat dicegah.'],
  ['closeAutoFocus', 'Event', 'Sebelum fokus otomatis kembali saat dialog ditutup. Dapat dicegah.'],
  ['escapeKeyDown', 'KeyboardEvent', 'Ketika Escape ditekan. Dapat dicegah.'],
  ['pointerDownOutside', 'PointerDownOutsideEvent', 'Ketika pointer ditekan di luar content. Dapat dicegah.'],
  ['focusOutside', 'FocusOutsideEvent', 'Ketika fokus bergerak ke luar content. Dapat dicegah.'],
  ['interactOutside', 'PointerDownOutsideEvent | FocusOutsideEvent', 'Ketika pointer atau fokus berpindah ke luar content. Dapat dicegah.'],
]

const TOOLTIP_BEHAVIOR: ApiRow[] = [
  ['disableHoverableContent', 'boolean', 'Tutup tooltip begitu pointer meninggalkan pemicu, walau menuju isi.'],
  ['disableClosingTrigger', 'boolean', 'Pertahankan tooltip saat pemicu diklik.'],
  ['disabled', 'boolean', 'Nonaktifkan tooltip.'],
  ['ignoreNonKeyboardFocus', 'boolean', 'Buka lewat fokus hanya ketika pemicu memenuhi :focus-visible.'],
]

export const DISCLOSURE: readonly ComponentFamily[] = [
  {
    id: 'accordion',
    name: 'Accordion',
    description: 'Buka dan tutup bagian dalam daftar, dengan pilihan satu atau beberapa bagian aktif.',
    parts: [
      {
        name: 'Accordion',
        summary: 'Mengelola bagian yang terbuka dan arah navigasi.',
        props: [
          ['type', 'single | multiple', 'Pilih pola satu atau beberapa bagian.', 'Diinferensikan dari nilai'],
          ['modelValue', 'string | string[]', 'Nilai bagian aktif dengan v-model.'],
          ['defaultValue', 'string | string[]', 'Bagian yang aktif saat pertama kali dirender.'],
          ['collapsible', 'boolean', 'Pada mode single, izinkan bagian aktif ditutup kembali.', 'false'],
          ['disabled', 'boolean', 'Nonaktifkan seluruh accordion.', 'false'],
          ['dir', 'ltr | rtl', 'Arah baca untuk navigasi horizontal.', 'Dari konteks'],
          ['orientation', 'vertical | horizontal', 'Arah navigasi tombol panah.', 'vertical'],
          ['unmountOnHide', 'boolean', 'Lepas isi bagian yang tertutup dari DOM.', 'true'],
          ...elementProps('div'),
        ],
        slots: [['default', '{ modelValue }', 'AccordionItem serta akses ke nilai aktif.']],
        events: [['update:modelValue', 'string | string[] | undefined', 'Bagian aktif berubah.']],
        keyboard: [
          ['↑ / ↓', 'Fokus ke pemicu sebelumnya atau berikutnya pada orientasi vertikal.'],
          ['← / →', 'Pindahkan fokus antarpemicu pada orientasi horizontal, mengikuti arah baca.'],
          ['Home / End', 'Fokus ke pemicu pertama atau terakhir.'],
        ],
      },
      {
        name: 'AccordionItem',
        summary: 'Mengelompokkan satu pemicu dan panelnya.',
        props: [
          ['value', 'string · wajib', 'Id unik bagian di dalam Accordion.'],
          ['disabled', 'boolean', 'Nonaktifkan pemicu bagian ini.', 'false'],
          ['unmountOnHide', 'boolean', 'Atur pelepasan panel dari DOM untuk bagian ini.', 'Dari Accordion'],
          ...elementProps('div'),
          CLASS_PROP,
        ],
        slots: [['default', '{ open: boolean }', 'AccordionTrigger, AccordionContent, dan status buka bagian.']],
        keyboard: [['Tab', 'Fokuskan pemicunya atau kontrol di dalam panel yang terbuka.']],
      },
      {
        name: 'AccordionTrigger',
        summary: 'Tombol yang membuka atau menutup panel terkait.',
        props: [...elementProps('button'), CLASS_PROP],
        slots: [
          ['default', 'VNode', 'Label pemicu.'],
          ['icon', 'VNode', 'Pengganti ikon chevron bawaan.'],
        ],
        keyboard: [
          ['Tab', 'Fokuskan pemicu yang aktif.'],
          ['Enter / Spasi', 'Buka atau tutup panel sesuai konfigurasi Accordion.'],
          ['Tombol panah / Home / End', 'Pindahkan fokus antarpemicu menurut aturan Accordion.'],
        ],
      },
      {
        name: 'AccordionContent',
        summary: 'Panel isi yang mengikuti status AccordionItem.',
        props: [
          ['forceMount', 'boolean', 'Pertahankan panel untuk transisi kustom.', 'false'],
          ...elementProps('div'),
          CLASS_PROP,
        ],
        slots: [['default', 'VNode', 'Isi panel.']],
        keyboard: FOCUSABLE_PANEL,
      },
    ],
  },
  {
    id: 'tabs',
    name: 'Tabs',
    description: 'Bagi tampilan menjadi panel sejajar dan tampilkan panel tab terpilih.',
    parts: [
      {
        name: 'Tabs',
        summary: 'Mengelola nilai, orientasi, dan cara aktivasi tab.',
        props: [
          ['modelValue', 'string | number', 'Nilai panel aktif dengan v-model.'],
          ['defaultValue', 'string | number', 'Panel yang aktif saat awal.'],
          ['orientation', 'horizontal | vertical', 'Arah daftar dan navigasi tombol panah.', 'horizontal'],
          ['dir', 'ltr | rtl', 'Arah baca untuk navigasi horizontal.', 'Dari konteks'],
          ['activationMode', 'automatic | manual', 'Aktifkan saat fokus berubah atau setelah konfirmasi.', 'automatic'],
          ['unmountOnHide', 'boolean', 'Lepas isi panel tidak aktif dari DOM.', 'true'],
          ...elementProps('div'),
          CLASS_PROP,
        ],
        slots: [['default', '{ modelValue }', 'TabsList dan panel, beserta nilai aktif.']],
        events: [['update:modelValue', 'string | number', 'Nilai tab aktif berubah.']],
        keyboard: [['Tab', 'Masuk ke tab aktif, lalu keluar dari daftar menuju panel atau kontrol berikutnya.']],
      },
      {
        name: 'TabsList',
        summary: 'Daftar pemicu yang berbagi pengelolaan fokus.',
        props: [
          ['loop', 'boolean', 'Lanjutkan fokus dari ujung ke awal dan sebaliknya.', 'true'],
          ...elementProps('div'),
          CLASS_PROP,
        ],
        slots: [['default', 'VNode', 'Satu atau beberapa TabsTrigger.']],
        keyboard: [
          ['← / →', 'Fokus ke tab sebelah pada daftar horizontal.'],
          ['↑ / ↓', 'Fokus ke tab sebelah pada daftar vertikal.'],
          ['Home / End', 'Fokus ke tab pertama atau terakhir.'],
        ],
      },
      {
        name: 'TabsTrigger',
        summary: 'Tombol yang terhubung ke panel dengan value yang sama.',
        props: [
          ['value', 'string | number · wajib', 'Nilai yang sama dengan TabsContent terkait.'],
          ['disabled', 'boolean', 'Lewati tab saat navigasi.', 'false'],
          ...elementProps('button'),
          CLASS_PROP,
        ],
        slots: [['default', 'VNode', 'Label tab.']],
        keyboard: [
          ['Enter / Spasi', 'Aktifkan tab yang berfokus, termasuk pada mode manual.'],
          ['Tombol panah', 'Pindahkan fokus. Pada mode automatic, fokus juga mengaktifkan tab.'],
        ],
      },
      {
        name: 'TabsContent',
        summary: 'Panel terkait yang tampil saat tab dipilih.',
        props: [
          ['value', 'string | number · wajib', 'Nilai yang sama dengan TabsTrigger.'],
          ['forceMount', 'boolean', 'Pertahankan panel untuk penanganan visibilitas atau transisi sendiri.', 'false'],
          ...elementProps('div'),
          CLASS_PROP,
        ],
        slots: [['default', 'VNode', 'Isi panel tab.']],
        keyboard: [['Tab', 'Masuk ke panel aktif lalu berpindah ke elemen fokus di dalamnya.']],
      },
    ],
  },
  {
    id: 'dialog',
    name: 'Dialog',
    description: 'Buka panel untuk menyelesaikan tindakan terfokus, dengan judul dan deskripsi aksesibel.',
    note: 'Gunakan DialogTitle dan DialogDescription agar dialog punya nama dan konteks. Pilih DialogScrollContent untuk isi panjang pada layar kecil.',
    parts: [
      {
        name: 'Dialog',
        summary: 'Mengelola status buka dan ruang lingkup modal.',
        props: [
          ['open', 'boolean', 'Status terkontrol dengan v-model:open.'],
          ['defaultOpen', 'boolean', 'Status awal tanpa v-model:open.', 'false'],
          ['modal', 'boolean', 'Tahan fokus di dalam dialog dan buat area luar tidak interaktif.', 'true'],
          ['unmountOnHide', 'boolean', 'Lepaskan content dan overlay dari DOM setelah ditutup.', 'true'],
        ],
        slots: [['default', '{ open: boolean, close: () => void }', 'Pemicu, content, serta akses ke status dan penutup.']],
        events: [['update:open', 'boolean', 'Status buka dialog berubah.']],
        keyboard: DIALOG_KEYS,
      },
      {
        name: 'DialogTrigger',
        summary: 'Buka dialog dari tombol atau elemen interaktif milik konsumen.',
        props: elementProps('button'),
        slots: [['default', 'VNode', 'Label atau satu anak interaktif bila asChild aktif.']],
        keyboard: BUTTON_KEYS,
      },
      {
        name: 'DialogContent',
        summary: 'Panel modal dengan portal, latar bawaan, dan tombol tutup opsional.',
        props: [
          ['showCloseButton', 'boolean', 'Tampilkan tombol tutup bawaan di sudut panel.', 'true'],
          ...DIALOG_CONTENT_PROPS,
        ],
        slots: [
          ['default', 'VNode', 'Isi dialog, termasuk judul, deskripsi, dan aksi.'],
          ['overlay', 'VNode', 'Ganti latar bawaan dengan DialogOverlay yang disesuaikan.'],
        ],
        events: DIALOG_CONTENT_EVENTS,
        keyboard: DIALOG_KEYS,
      },
      {
        name: 'DialogScrollContent',
        summary: 'Alternatif panel modal dengan kontainer yang dapat digulir.',
        props: DIALOG_CONTENT_PROPS,
        slots: [['default', 'VNode', 'Isi dialog panjang. Tombol tutup disediakan di sudut panel.']],
        events: DIALOG_CONTENT_EVENTS,
        keyboard: DIALOG_KEYS,
      },
      {
        name: 'DialogOverlay',
        summary: 'Latar dialog modal. Pakai slot overlay pada DialogContent untuk menyesuaikannya.',
        props: [
          ['forceMount', 'boolean', 'Pertahankan latar ketika dialog ditutup untuk transisi kustom.', 'false'],
          ...elementProps('div'),
          CLASS_PROP,
        ],
        slots: [['default', 'VNode', 'Isi latar opsional. Tempatkan kontrol di dalam content agar dapat dijangkau fokus.']],
      },
      {
        name: 'DialogTitle',
        summary: 'Memberi nama aksesibel untuk dialog.',
        props: [...elementProps('h2'), CLASS_PROP],
        slots: [['default', 'VNode', 'Judul dialog yang singkat dan spesifik.']],
      },
      {
        name: 'DialogDescription',
        summary: 'Menjelaskan tujuan atau hasil tindakan di dialog.',
        props: [...elementProps('p'), CLASS_PROP],
        slots: [['default', 'VNode', 'Deskripsi yang dirujuk pembaca layar.']],
      },
      {
        name: 'DialogHeader',
        summary: 'Mengatur posisi judul dan deskripsi di atas dialog.',
        props: [CLASS_PROP],
        slots: [['default', 'VNode', 'DialogTitle dan DialogDescription.']],
      },
      {
        name: 'DialogFooter',
        summary: 'Mengelompokkan aksi di bawah isi dialog.',
        props: [CLASS_PROP],
        slots: [['default', 'VNode', 'Aksi seperti batal, tutup, atau simpan.']],
        keyboard: FOCUSABLE_PANEL,
      },
      {
        name: 'DialogClose',
        summary: 'Tombol yang menutup dialog dari dalam panel.',
        props: elementProps('button'),
        slots: [['default', 'VNode', 'Label atau satu anak interaktif bila asChild aktif.']],
        keyboard: BUTTON_KEYS,
      },
    ],
  },
  {
    id: 'tooltip',
    name: 'Tooltip',
    description: 'Berikan keterangan singkat saat pemicu ditunjuk dengan pointer atau menerima fokus.',
    note: 'Tooltip cocok untuk keterangan singkat. Tampilkan petunjuk penting langsung di halaman dan gunakan Popover atau Dialog untuk isi yang perlu diklik.',
    parts: [
      {
        name: 'Tooltip',
        summary: 'Mengelola satu pemicu dan isi tooltip.',
        props: [
          ['open', 'boolean', 'Status terkontrol dengan v-model:open.'],
          ['defaultOpen', 'boolean', 'Status awal tanpa v-model:open.', 'false'],
          ['delayDuration', 'number', 'Jeda buka untuk pemicu ini, dalam milidetik.', 'Dari TooltipProvider'],
          ...TOOLTIP_BEHAVIOR,
        ],
        slots: [['default', '{ open: boolean }', 'TooltipTrigger, TooltipContent, dan status buka.']],
        events: [['update:open', 'boolean', 'Status buka tooltip berubah.']],
        keyboard: [['Escape', 'Tutup tooltip yang tampil.']],
      },
      {
        name: 'TooltipProvider',
        summary: 'Berbagi konfigurasi dan jeda antartooltip.',
        props: [
          ['delayDuration', 'number', 'Jeda setelah pointer masuk ke pemicu, dalam milidetik.', '0'],
          ['skipDelayDuration', 'number', 'Jendela waktu untuk membuka tooltip berikutnya tanpa jeda, dalam milidetik.', '300'],
          ['content', 'TooltipContentProps (Reka UI)', 'Pengaturan default posisi untuk tooltip anak.'],
          ...TOOLTIP_BEHAVIOR,
        ],
        slots: [['default', 'VNode', 'Satu atau beberapa Tooltip.']],
      },
      {
        name: 'TooltipTrigger',
        summary: 'Elemen fokus yang memberi akses ke keterangan.',
        props: [
          ['reference', 'ReferenceElement', 'Referensi posisi alternatif, misalnya elemen virtual.'],
          ...elementProps('button'),
        ],
        slots: [['default', 'VNode', 'Label atau satu anak interaktif bila asChild aktif.']],
        keyboard: [
          ['Tab / Shift + Tab', 'Tampilkan saat fokus masuk, tutup ketika fokus pindah.'],
          ['Escape', 'Tutup tanpa memindahkan fokus.'],
        ],
      },
      {
        name: 'TooltipContent',
        summary: 'Teks keterangan yang mengikuti posisi pemicu melalui portal.',
        props: [
          ['side', 'top | right | bottom | left', 'Sisi yang diprioritaskan.', 'top'],
          ['sideOffset', 'number', 'Jarak dari pemicu dalam piksel.', '4'],
          ['align', 'start | center | end', 'Posisi sepanjang sisi yang dipilih.', 'center'],
          ['alignOffset', 'number', 'Offset untuk perataan.', '0'],
          ['avoidCollisions', 'boolean', 'Geser atau balik posisi saat menabrak batas.', 'true'],
          ['collisionBoundary', 'Element | (Element | null)[] | null', 'Batas perhitungan posisi.', 'Viewport'],
          ['collisionPadding', 'number | Partial<Record<Side, number>>', 'Jarak aman dari setiap sisi batas.', '0'],
          ['arrowPadding', 'number', 'Jarak minimum anak panah dari sudut konten.', '0'],
          ['sticky', 'partial | always', 'Atur penempatan saat pemicu mulai keluar batas.', 'partial'],
          ['hideWhenDetached', 'boolean', 'Sembunyikan isi ketika pemicu terlepas dari area terlihat.', 'false'],
          ['positionStrategy', 'absolute | fixed', 'Strategi posisi CSS.', 'fixed'],
          ['updatePositionStrategy', 'optimized | always', 'Kapan posisi isi dihitung ulang.', 'optimized'],
          ['ariaLabel', 'string', 'Teks baca alternatif bila isi perlu keterangan berbeda.', 'Teks isi'],
          ['forceMount', 'boolean', 'Pertahankan content di DOM untuk transisi kustom.', 'false'],
          ...elementProps('div'),
          CLASS_PROP,
        ],
        slots: [['default', 'VNode', 'Keterangan singkat tanpa kontrol interaktif.']],
        events: [
          ['escapeKeyDown', 'KeyboardEvent', 'Dapat dicegah saat Escape ditekan.'],
          ['pointerDownOutside', 'Event', 'Dapat dicegah ketika pointer ditekan di luar tooltip.'],
        ],
        keyboard: [['Escape', 'Tutup tooltip. Fokus tetap di pemicu karena isi tooltip bukan pemberhentian Tab.']],
      },
    ],
  },
]
