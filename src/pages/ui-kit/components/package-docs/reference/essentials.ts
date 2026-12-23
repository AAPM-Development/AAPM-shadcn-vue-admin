import type { ApiRow, ComponentFamily, ComponentPart, KeyRow } from './types'

import { BUTTON_KEYS, CLASS_PROP, elementProps } from './types'

const OPEN_PROPS: ApiRow[] = [
  ['open', 'boolean', 'Status buka dengan v-model:open.'],
  ['defaultOpen', 'boolean', 'Terbuka saat pertama kali dirender.', 'false'],
]
const OPEN_EVENTS: ApiRow[] = [['update:open', 'boolean', 'Status buka berubah.']]
const PLACE_PROPS: ApiRow[] = [
  ['side', 'top | right | bottom | left', 'Sisi terhadap pemicu.'],
  ['align', 'start | center | end', 'Perataan terhadap pemicu.'],
  ['sideOffset', 'number', 'Jarak dari pemicu dalam piksel.'],
  CLASS_PROP,
]
const PANEL_KEYS: KeyRow[] = [
  ['Tab / Shift + Tab', 'Jelajahi kontrol di dalam panel.'],
  ['Escape', 'Tutup panel dan kembalikan fokus ke pemicunya.'],
]
const text = (name: string, summary: string): ComponentPart => ({ name, summary, props: [CLASS_PROP], slots: [['default', 'VNode', 'Isi elemen.']] })

export const MORE_FOUNDATIONS: readonly ComponentFamily[] = [
  {
    id: 'breadcrumb',
    name: 'Breadcrumb',
    description: 'Tunjukkan letak halaman dalam aplikasi dan jalan kembali ke atasnya.',
    note: 'Halaman yang sedang dibuka memakai BreadcrumbPage, bukan tautan.',
    parts: [
      text('Breadcrumb', 'Navigasi remah roti.'),
      text('BreadcrumbList', 'Daftar berurutan dari akar ke halaman ini.'),
      text('BreadcrumbItem', 'Satu tingkat.'),
      { name: 'BreadcrumbLink', summary: 'Tautan ke tingkat di atasnya.', props: [...elementProps('a'), CLASS_PROP], slots: [['default', 'VNode', 'Nama halaman.']], keyboard: [['Enter', 'Buka halaman.']] },
      text('BreadcrumbPage', 'Halaman yang sedang dibuka.'),
      { name: 'BreadcrumbSeparator', summary: 'Pemisah antartingkat.', props: [CLASS_PROP], slots: [['default', 'VNode', 'Pengganti tanda panah.']] },
    ],
  },
  {
    id: 'empty',
    name: 'Empty',
    description: 'Jelaskan mengapa sebuah daftar kosong dan apa yang bisa dilakukan.',
    parts: [
      text('Empty', 'Wadah keadaan kosong.'),
      text('EmptyHeader', 'Kelompok gambar, judul, dan penjelasan.'),
      { name: 'EmptyMedia', summary: 'Ikon atau gambar.', props: [['variant', 'default | icon', 'icon memberi kotak lembut di belakang ikon.', 'default'], CLASS_PROP], slots: [['default', 'VNode', 'Ikon atau gambar.']] },
      text('EmptyTitle', 'Apa yang kosong.'),
      text('EmptyDescription', 'Penjelasan singkat.'),
      text('EmptyContent', 'Aksi yang bisa dilakukan.'),
    ],
  },
  {
    id: 'progress',
    name: 'Progress',
    description: 'Tunjukkan bagian pekerjaan yang sudah selesai, misalnya unggahan.',
    note: 'Beri nama lewat aria-label. Untuk pekerjaan yang lamanya tidak diketahui pakai WaitRing.',
    parts: [{ name: 'Progress', summary: 'Bilah kemajuan.', props: [['modelValue', 'number | null', 'Bagian yang selesai.', '0'], ['max', 'number', 'Nilai saat selesai seluruhnya.', '100'], CLASS_PROP] }],
  },
  {
    id: 'skeleton',
    name: 'Skeleton',
    description: 'Tahan tempat isi yang sedang dimuat agar halaman tidak bergeser.',
    note: 'Samakan ukurannya dengan isi yang akan datang, lalu beri aria-busy pada wadahnya.',
    parts: [{ name: 'Skeleton', summary: 'Kotak pengganti isi.', props: [CLASS_PROP] }],
  },
  {
    id: 'table',
    name: 'Table',
    description: 'Susun data dalam baris dan kolom.',
    note: 'Beri nama lewat TableCaption atau aria-label. Letakkan tabel lebar di dalam wadah yang bisa digeser, dan rata kananan angka.',
    parts: [
      text('Table', 'Tabel di dalam wadah yang bisa digeser.'),
      text('TableCaption', 'Nama tabel.'),
      text('TableHeader', 'Kelompok baris judul.'),
      text('TableBody', 'Kelompok baris data.'),
      text('TableFooter', 'Baris jumlah.'),
      text('TableRow', 'Satu baris.'),
      text('TableHead', 'Judul kolom.'),
      text('TableCell', 'Isi satu sel.'),
    ],
  },
]

export const MORE_FORMS: readonly ComponentFamily[] = [
  {
    id: 'calendar',
    name: 'Calendar',
    description: 'Kalender yang selalu terlihat. Untuk field tanggal pakai DateInput.',
    note: 'Nilainya memakai DateValue dari @internationalized/date. Isi locale dengan id-ID agar hari dan bulan berbahasa Indonesia.',
    parts: [
      {
        name: 'Calendar',
        summary: 'Pilih satu tanggal di dalam bulan.',
        props: [
          ['modelValue', 'DateValue', 'Tanggal terpilih dengan v-model.'],
          ['locale', 'string', 'Bahasa hari dan bulan.', 'en'],
          ['layout', 'month-and-year | month-only | year-only', 'Pilihan bulan dan tahun di bagian atas.'],
          ['minValue / maxValue', 'DateValue', 'Tanggal paling awal dan paling akhir.'],
          ['isDateUnavailable', '(date) => boolean', 'Tanggal yang tidak bisa dipilih.'],
          ['disabled', 'boolean', 'Nonaktifkan kalender.', 'false'],
          CLASS_PROP,
        ],
        events: [['update:modelValue', 'DateValue | undefined', 'Tanggal dipilih.']],
        keyboard: [['Tombol panah', 'Pindah hari atau minggu.'], ['Page Up / Page Down', 'Pindah bulan.'], ['Enter / Spasi', 'Pilih tanggal.']],
      },
    ],
  },
  {
    id: 'native-select',
    name: 'NativeSelect',
    description: 'Pilihan pendek dengan daftar bawaan perangkat; paling nyaman di ponsel.',
    parts: [
      { name: 'NativeSelect', summary: 'Elemen select dengan gaya AAPM.', props: [['modelValue', 'string | number', 'Nilai terpilih dengan v-model.'], CLASS_PROP], slots: [['default', 'VNode', 'Deretan NativeSelectOption.']], events: [['update:modelValue', 'string | number', 'Pilihan berubah.']], keyboard: [['↑ / ↓', 'Ganti pilihan.'], ['Ketik', 'Lompat ke pilihan yang cocok.']] },
      { name: 'NativeSelectOption', summary: 'Satu pilihan.', props: [['value', 'string | number', 'Nilai pilihan.'], ['disabled', 'boolean', 'Pilihan tidak bisa diambil.'], CLASS_PROP], slots: [['default', 'VNode', 'Tulisan pilihan.']] },
    ],
  },
  {
    id: 'radio-group',
    name: 'RadioGroup',
    description: 'Pilih satu dari sedikit pilihan yang semuanya terlihat.',
    parts: [
      {
        name: 'RadioGroup',
        summary: 'Mengelola pilihan aktif.',
        props: [
          ['modelValue', 'string', 'Nilai terpilih dengan v-model.'],
          ['defaultValue', 'string', 'Nilai awal tanpa v-model.'],
          ['name', 'string', 'Nama field saat formulir dikirim.'],
          ['orientation', 'vertical | horizontal', 'Arah tombol panah.'],
          ['disabled', 'boolean', 'Nonaktifkan semua pilihan.', 'false'],
          CLASS_PROP,
        ],
        slots: [['default', 'VNode', 'RadioGroupItem dan labelnya.']],
        events: [['update:modelValue', 'string', 'Pilihan berubah.']],
        keyboard: [['Tab', 'Masuk ke pilihan aktif.'], ['Tombol panah', 'Pindah dan pilih.']],
      },
      { name: 'RadioGroupItem', summary: 'Satu pilihan.', props: [['value', 'string · wajib', 'Nilai pilihan.'], ['id', 'string', 'Pasangkan dengan for pada Label.'], ['disabled', 'boolean', 'Nonaktifkan pilihan ini.', 'false'], CLASS_PROP] },
    ],
  },
  {
    id: 'select',
    name: 'Select',
    description: 'Pilihan pendek dengan kelompok dan gaya AAPM penuh.',
    note: 'Untuk daftar panjang pakai SearchSelect.',
    parts: [
      {
        name: 'Select',
        summary: 'Mengelola nilai dan status buka.',
        props: [
          ['modelValue', 'string | string[]', 'Nilai terpilih dengan v-model.'],
          ['defaultValue', 'string | string[]', 'Nilai awal tanpa v-model.'],
          ['multiple', 'boolean', 'Izinkan beberapa pilihan.', 'false'],
          ['name', 'string', 'Nama field saat formulir dikirim.'],
          ['disabled', 'boolean', 'Nonaktifkan field.', 'false'],
          ...OPEN_PROPS,
        ],
        slots: [['default', '{ modelValue, open }', 'SelectTrigger dan SelectContent.']],
        events: [['update:modelValue', 'string | string[]', 'Pilihan berubah.'], ...OPEN_EVENTS],
      },
      { name: 'SelectTrigger', summary: 'Field yang membuka daftar.', props: [['size', 'sm | default', 'Tinggi field.', 'default'], CLASS_PROP], slots: [['default', 'VNode', 'SelectValue.']], keyboard: [['Enter / Spasi / ↓', 'Buka daftar.'], ['Ketik', 'Lompat ke pilihan yang cocok.']] },
      { name: 'SelectValue', summary: 'Tulisan pilihan aktif.', props: [['placeholder', 'string', 'Tulisan saat belum ada pilihan.']] },
      { name: 'SelectContent', summary: 'Daftar pilihan.', props: [['position', 'item-aligned | popper', 'Cara daftar ditempatkan.', 'popper'], ...PLACE_PROPS], slots: [['default', 'VNode', 'Isi daftar.']], keyboard: [['↑ / ↓ / Home / End', 'Jelajahi pilihan.'], ['Enter', 'Ambil pilihan.'], ['Escape', 'Tutup daftar.']] },
      text('SelectGroup', 'Kelompok pilihan.'),
      text('SelectLabel', 'Nama kelompok.'),
      { name: 'SelectItem', summary: 'Satu pilihan.', props: [['value', 'string · wajib', 'Nilai pilihan.'], ['disabled', 'boolean', 'Pilihan tidak bisa diambil.', 'false'], ['textValue', 'string', 'Teks untuk pencarian ketik.'], CLASS_PROP], slots: [['default', 'VNode', 'Tulisan pilihan.']] },
    ],
  },
]

export const MORE_DISCLOSURE: readonly ComponentFamily[] = [
  {
    id: 'alert-dialog',
    name: 'AlertDialog',
    description: 'Minta kepastian sebelum tindakan yang tidak bisa dibatalkan.',
    note: 'Klik di luar tidak menutupnya: pengguna harus memilih. Tulis akibatnya, bukan sekadar Anda yakin.',
    parts: [
      { name: 'AlertDialog', summary: 'Mengelola status buka.', props: OPEN_PROPS, slots: [['default', '{ open }', 'Pemicu dan isi.']], events: OPEN_EVENTS },
      { name: 'AlertDialogTrigger', summary: 'Tombol yang membuka dialog.', props: elementProps('button'), slots: [['default', 'VNode', 'Tombol.']], keyboard: BUTTON_KEYS },
      { name: 'AlertDialogContent', summary: 'Panel dialog.', props: [CLASS_PROP], slots: [['default', 'VNode', 'Isi dialog.']], keyboard: PANEL_KEYS },
      text('AlertDialogHeader', 'Kelompok judul dan penjelasan.'),
      text('AlertDialogTitle', 'Pertanyaannya.'),
      text('AlertDialogDescription', 'Akibat dari tindakan ini.'),
      text('AlertDialogFooter', 'Kelompok tombol.'),
      { name: 'AlertDialogCancel', summary: 'Batalkan dan tutup.', props: [CLASS_PROP], slots: [['default', 'VNode', 'Tulisan tombol.']], keyboard: BUTTON_KEYS },
      { name: 'AlertDialogAction', summary: 'Lanjutkan dan tutup.', props: [CLASS_PROP], slots: [['default', 'VNode', 'Tulisan tombol.']], keyboard: BUTTON_KEYS },
    ],
  },
  {
    id: 'collapsible',
    name: 'Collapsible',
    description: 'Buka dan tutup satu bagian tambahan.',
    parts: [
      { name: 'Collapsible', summary: 'Mengelola status buka.', props: [...OPEN_PROPS, ['disabled', 'boolean', 'Nonaktifkan pemicu.', 'false']], slots: [['default', '{ open }', 'Pemicu dan isi.']], events: OPEN_EVENTS },
      { name: 'CollapsibleTrigger', summary: 'Tombol buka tutup.', props: elementProps('button'), slots: [['default', 'VNode', 'Tombol.']], keyboard: BUTTON_KEYS },
      text('CollapsibleContent', 'Bagian yang dibuka.'),
    ],
  },
  {
    id: 'dropdown-menu',
    name: 'DropdownMenu',
    description: 'Kumpulan tindakan di balik satu tombol, misalnya aksi baris tabel.',
    note: 'Beri nama pada tombol yang hanya berisi ikon.',
    parts: [
      { name: 'DropdownMenu', summary: 'Mengelola status buka.', props: [...OPEN_PROPS, ['modal', 'boolean', 'Tahan interaksi di luar menu saat terbuka.', 'true']], slots: [['default', '{ open }', 'Pemicu dan isi.']], events: OPEN_EVENTS },
      { name: 'DropdownMenuTrigger', summary: 'Tombol yang membuka menu.', props: elementProps('button'), slots: [['default', 'VNode', 'Tombol.']], keyboard: [['Enter / Spasi / ↓', 'Buka menu dan pilih tindakan pertama.']] },
      { name: 'DropdownMenuContent', summary: 'Daftar tindakan.', props: PLACE_PROPS, slots: [['default', 'VNode', 'Isi menu.']], keyboard: [['↑ / ↓ / Home / End', 'Jelajahi tindakan.'], ['Escape', 'Tutup menu.']] },
      { name: 'DropdownMenuItem', summary: 'Satu tindakan.', props: [['variant', 'default | destructive', 'Tandai tindakan yang menghapus.', 'default'], ['inset', 'boolean', 'Sejajarkan dengan tindakan yang berikon.', 'false'], ['disabled', 'boolean', 'Nonaktifkan tindakan.', 'false'], CLASS_PROP], slots: [['default', 'VNode', 'Ikon dan tulisan.']], events: [['select', 'Event', 'Tindakan dipilih.']] },
      { name: 'DropdownMenuCheckboxItem', summary: 'Pilihan yang bisa aktif atau tidak.', props: [['modelValue', 'boolean | indeterminate', 'Status aktif dengan v-model.'], ['disabled', 'boolean', 'Nonaktifkan pilihan.', 'false'], CLASS_PROP], slots: [['default', 'VNode', 'Tulisan pilihan.']], events: [['update:modelValue', 'boolean', 'Status berubah.']] },
      text('DropdownMenuLabel', 'Nama kelompok.'),
      { name: 'DropdownMenuSeparator', summary: 'Garis antarkelompok.', props: [CLASS_PROP] },
    ],
  },
  {
    id: 'popover',
    name: 'Popover',
    description: 'Panel kecil di dekat pemicunya, misalnya saringan daftar.',
    parts: [
      { name: 'Popover', summary: 'Mengelola status buka.', props: [...OPEN_PROPS, ['modal', 'boolean', 'Tahan interaksi di luar panel.', 'false']], slots: [['default', '{ open, close }', 'Pemicu dan isi.']], events: OPEN_EVENTS },
      { name: 'PopoverTrigger', summary: 'Tombol yang membuka panel.', props: elementProps('button'), slots: [['default', 'VNode', 'Tombol.']], keyboard: BUTTON_KEYS },
      { name: 'PopoverContent', summary: 'Isi panel.', props: PLACE_PROPS, slots: [['default', 'VNode', 'Kontrol atau keterangan.']], keyboard: PANEL_KEYS },
    ],
  },
  {
    id: 'sheet',
    name: 'Sheet',
    description: 'Panel dari tepi layar untuk rincian tanpa meninggalkan halaman.',
    parts: [
      { name: 'Sheet', summary: 'Mengelola status buka.', props: OPEN_PROPS, slots: [['default', '{ open }', 'Pemicu dan isi.']], events: OPEN_EVENTS },
      { name: 'SheetTrigger', summary: 'Tombol yang membuka panel.', props: elementProps('button'), slots: [['default', 'VNode', 'Tombol.']], keyboard: BUTTON_KEYS },
      { name: 'SheetContent', summary: 'Panel di tepi layar.', props: [['side', 'top | right | bottom | left', 'Tepi asal panel.', 'right'], CLASS_PROP], slots: [['default', 'VNode', 'Isi panel.']], keyboard: PANEL_KEYS },
      text('SheetHeader', 'Kelompok judul dan penjelasan.'),
      text('SheetTitle', 'Judul panel.'),
      text('SheetDescription', 'Penjelasan singkat.'),
      text('SheetFooter', 'Kelompok tombol di bawah.'),
      { name: 'SheetClose', summary: 'Tutup panel.', props: elementProps('button'), slots: [['default', 'VNode', 'Tombol.']], keyboard: BUTTON_KEYS },
    ],
  },
]
