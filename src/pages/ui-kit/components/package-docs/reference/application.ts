import type { ApiRow, ComponentFamily, KeyRow } from './types'

import { BUTTON_KEYS, CLASS_PROP } from './types'

const FIELD_KEYS: KeyRow[] = [['Tab', 'Masuk atau keluar dari field.'], ['Enter', 'Merapikan isian lalu mengirim formulir.']]
const FIELD_PROPS: ApiRow[] = [
  ['name', 'string', 'Mengirim nilai baku lewat formulir HTML biasa.'],
  ['disabled', 'boolean', 'Nonaktifkan field.', 'false'],
  CLASS_PROP,
]

/** The parts an AAPM application is made of. */
export const APPLICATION: readonly ComponentFamily[] = [
  {
    id: 'app-frame',
    name: 'AppFrame',
    description: 'Kerangka aplikasi: menu gelap yang bisa diciutkan menjadi deretan ikon, header putih yang menempel, dan isi halaman.',
    note: 'Di ponsel menu menjadi laci di balik tombol header. Beri focus pada halaman pengisian (tambah, ubah): menu menciut sendiri dan kembali seperti pilihan pengguna sesudahnya. NavTree memakai RouterLink bila aplikasi punya router, atau tautan biasa bila tidak. Tampilkan hanya menu yang boleh dibuka pengguna.',
    parts: [
      {
        name: 'AppFrame',
        summary: 'Menu, header, dan isi dalam satu kerangka.',
        props: [
          ['focus', 'boolean', 'Halaman pengisian: menu menciut menjadi ikon.', 'false'],
          ['sidebar', 'dark | theme', 'Menu gelap, atau mengikuti tema halaman.', 'dark'],
          ['defaultOpen', 'boolean', 'Keadaan awal menu.', 'Pilihan terakhir pengguna'],
          ['centered', 'boolean', 'Batasi lebar isi dan letakkan di tengah.', 'false'],
          ['mainId', 'string', 'Id elemen main, tujuan tautan lewati.', 'konten-utama'],
          ['mainClass', 'HTMLAttributes["class"]', 'Kelas tambahan untuk isi halaman.'],
        ],
        slots: [
          ['brand', '{ rail, dark, mobile, panelClass }', 'Logo. Tampilkan simbol saja ketika rail bernilai true.'],
          ['menu', '{ rail, dark, mobile, panelClass }', 'NavTree. Teruskan rail dan panelClass.'],
          ['sidebar-footer', '{ rail, dark, mobile, panelClass }', 'Bagian bawah menu.'],
          ['header', 'VNode', 'Remah roti, pencarian, dan profil.'],
          ['banner', 'VNode', 'Pemberitahuan selebar halaman di bawah header.'],
          ['default', 'VNode', 'Isi halaman.'],
          ['after', 'VNode', 'Sesudah isi, misalnya navigasi bawah.'],
        ],
        keyboard: [['Ctrl / ⌘ + B', 'Buka atau ciutkan menu.'], ['Tab', 'Fokus pertama adalah tautan Lewati ke konten.']],
      },
      {
        name: 'NavTree',
        summary: 'Menu bertingkat tanpa batas kedalaman, terbuka atau sebagai deretan ikon.',
        props: [
          ['groups', 'NavTreeGroup[] · wajib', 'Kelompok menu; setiap isi berupa halaman atau kelompok lagi.'],
          ['current', 'string', 'Alamat halaman yang sedang dibuka. Lihat activeHref.'],
          ['rail', 'boolean', 'Hanya ikon; kelompok terbuka di sampingnya.', 'false'],
          ['panelClass', 'HTMLAttributes["class"]', 'Kelas panel samping. Isi dark di sebelah menu gelap.'],
          ['label', 'string', 'Nama navigasi untuk pembaca layar.', 'Menu utama'],
        ],
        slots: [['icon', '{ node }', 'Pengganti ikon untuk setiap menu tingkat pertama.']],
        keyboard: [
          ['Enter / Spasi / →', 'Buka kelompok dan pindah ke halaman pertamanya.'],
          ['↑ / ↓ / Home / End', 'Jelajahi isi panel.'],
          ['← / Escape', 'Tutup panel dan kembali ke ikonnya.'],
        ],
      },
    ],
    helpers: [
      { name: 'activeHref', typeName: '(path, links) => string | undefined', example: 'const current = activeHref(route.path, navLinks(groups.flatMap(g => g.items)))' },
      { name: 'navLinks', typeName: '(nodes) => NavTreeLink[]', example: 'const pages = navLinks(groups.flatMap(group => group.items))' },
    ],
  },
  {
    id: 'list-card',
    name: 'ListCard',
    description: 'Satu kartu untuk satu daftar: judul dan alat di atas, baris di tengah, halaman di bawah.',
    note: 'Alat daftar tetap terlihat di bawah header saat daftar panjang digulir. Letakkan tabel di dalam bingkainya sendiri agar tidak menggeser halaman.',
    parts: [
      {
        name: 'ListCard',
        summary: 'Kartu daftar dengan judul, alat, isi, dan kaki.',
        props: [
          ['title', 'string · wajib', 'Isi daftar ini.'],
          ['level', '2 | 3', 'Tingkat judul di halaman.', '2'],
          CLASS_PROP,
        ],
        slots: [
          ['default', 'VNode', 'Tabel atau daftar.'],
          ['tools', 'VNode', 'Pencarian dan saringan.'],
          ['actions', 'VNode', 'Aksi daftar; Tambah berada paling akhir.'],
          ['footer', 'VNode', 'Halaman atau jumlah.'],
        ],
      },
    ],
  },
  {
    id: 'erp-banner',
    name: 'ErpBanner',
    description: 'Judul laporan atau modul dengan ilustrasi bidang kerja.',
    note: 'ErpArea: administrasi, farm-monitoring, gudang, keuangan, laporan, pakan, pembelian, penjualan, produksi, sdm. ErpArtwork juga mencakup aman, kosong, dan pilih.',
    parts: [
      {
        name: 'ErpBanner',
        summary: 'Judul dan keterangan dengan warna sesuai modul.',
        props: [
          ['title', 'string · wajib', 'Judul laporan atau modul.'],
          ['description', 'string', 'Keterangan di bawah judul.'],
          ['area', 'ErpArea', 'Bidang kerja.', 'laporan'],
          ['level', '1 | 2 | 3', 'Tingkat judul.', '2'],
          CLASS_PROP,
        ],
      },
      {
        name: 'ErpIllustration',
        summary: 'Ilustrasi dekoratif untuk mendampingi teks, termasuk saat data kosong.',
        props: [['name', 'ErpArtwork · wajib', 'Nama ilustrasi bawaan.'], CLASS_PROP],
      },
    ],
  },
  {
    id: 'stat-tile',
    name: 'StatTile',
    description: 'Satu angka penting: apa, berapa, dan keterangannya.',
    note: 'Angka mengecil mengikuti lebar kotak dan tidak pernah terpotong, sampai miliaran di layar 320px.',
    parts: [
      {
        name: 'StatTile',
        summary: 'Kotak ringkas untuk satu angka.',
        props: [
          ['label', 'string · wajib', 'Nama angka.'],
          ['value', 'string · wajib', 'Angka yang sudah diformat, misalnya dengan formatRupiah.'],
          ['note', 'string', 'Keterangan kecil di bawah angka.'],
          ['illustration', 'ErpArtwork', 'Ilustrasi di sudut sebagai pengganti ikon.'],
          ['icon', 'Component', 'Ikon penanda.'],
          ['tone', 'green | teal | blue | amber | red', 'Warna latar ilustrasi atau ikon.', 'green'],
          CLASS_PROP,
        ],
        slots: [['icon', 'VNode', 'Pengganti ikon.']],
      },
    ],
  },
  {
    id: 'form-card',
    name: 'FormCard',
    description: 'Tata letak formulir: empat kolom di layar lebar, dua di kartu sempit, satu di ponsel, dengan kedua tepi tetap lurus.',
    note: 'Formulir mengukur lebarnya sendiri, jadi aturannya sama di halaman maupun di dalam dialog. Ikat isi slot FormItem ke field: nama, petunjuk, dan pesan kesalahan langsung terhubung.',
    parts: [
      {
        name: 'FormCard',
        summary: 'Satu bagian formulir beserta judulnya.',
        props: [['title', 'string', 'Judul bagian.'], ['description', 'string', 'Penjelasan singkat bila perlu.'], CLASS_PROP],
        slots: [['default', 'VNode', 'Isi bagian.'], ['actions', 'VNode', 'Aksi di sisi judul.']],
      },
      { name: 'FormGrid', summary: 'Kolom formulir yang menyesuaikan lebarnya sendiri.', props: [CLASS_PROP], slots: [['default', 'VNode', 'Deretan FormItem.']] },
      {
        name: 'FormItem',
        summary: 'Nama, field, petunjuk, dan pesan kesalahan.',
        props: [
          ['label', 'string · wajib', 'Nama field.'],
          ['span', 'short | normal | full', 'Lebar: tanggal dan nominal, field biasa, atau catatan.', 'normal'],
          ['required', 'boolean', 'Beri tanda wajib.', 'false'],
          ['error', 'string | null', 'Pesan kesalahan; menggantikan petunjuk.'],
          ['hint', 'string', 'Petunjuk di bawah field.'],
          ['id', 'string', 'Id field bila sudah ditentukan.', 'Dibuat otomatis'],
          CLASS_PROP,
        ],
        slots: [['default', '{ id, aria-describedby, aria-invalid, aria-required }', 'Field. Pakai v-bind untuk semuanya.']],
      },
      { name: 'FormActions', summary: 'Batal dan Simpan di akhir formulir; berbagi lebar di ponsel.', props: [CLASS_PROP], slots: [['default', 'VNode', 'Tombol, aksi utama paling akhir.'], ['status', 'VNode', 'Hal yang masih perlu diketahui.']] },
    ],
    helpers: [{ name: 'focusFirstError', typeName: '(root) => boolean', example: 'if (!valid.value)\n  focusFirstError(form.value)' }],
  },
  {
    id: 'line-items',
    name: 'LineItems',
    description: 'Baris dokumen yang diisi: barang, jumlah, harga, dan jumlah akhirnya tepat di bawah kolom nominal.',
    note: 'Kolom nominal selalu muat 9.999.999.999,99. Bila ruang tidak cukup, setiap baris menjadi susunan field; tidak ada geser ke samping.',
    parts: [
      {
        name: 'LineItems',
        summary: 'Tabel isian dengan tambah, hapus, kesalahan per field, dan total.',
        props: [
          ['columns', 'LineColumn[] · wajib', 'Kolom: key, label, dan kind (text, choice, quantity, amount).'],
          ['rows', 'T[] · wajib', 'Data baris.'],
          ['rowKey', '(row, index) => string | number · wajib', 'Penanda baris yang tidak berubah saat diisi.'],
          ['label', 'string · wajib', 'Nama tabel untuk pembaca layar.'],
          ['errors', 'Record<key, Record<column, string>>', 'Pesan kesalahan per baris dan kolom.'],
          ['totals', '{ label, value, column? }[]', 'Jumlah di bawah kolom nominal.'],
          ['addLabel', 'string', 'Tulisan tombol tambah.', 'Tambah baris'],
          ['least', 'number', 'Jumlah baris yang harus tersisa.', '1'],
          ['readonly', 'boolean', 'Tanpa tambah dan hapus.', 'false'],
        ],
        slots: [['cell-[key]', '{ row, index, field }', 'Field untuk satu kolom. Pakai v-bind="field".']],
        events: [['add', '[]', 'Tambah baris. Fokus pindah ke baris baru.'], ['remove', '[row, index]', 'Hapus baris.']],
        keyboard: [['Tab', 'Pindah antarfield dari kiri ke kanan.'], ...BUTTON_KEYS.slice(1)],
      },
    ],
  },
  {
    id: 'number-input',
    name: 'NumberInput',
    description: 'Isian angka Indonesia: titik untuk ribuan, koma untuk desimal, Rp 1.000.000,00 untuk uang.',
    note: 'Yang tampil berformat, yang tersimpan dan terkirim angka baku: 1000000. Titik dari papan angka dibaca sebagai koma. Untuk angka yang tidak boleh berubah satu digit pun, pakai v-model.string.',
    parts: [
      {
        name: 'NumberInput',
        summary: 'Field angka, uang, dan persen.',
        props: [
          ['modelValue', 'number | string | null', 'Nilai baku dengan v-model, atau v-model.string.'],
          ['kind', 'currency | quantity | percent | integer', 'Jenis angka.', 'quantity'],
          ['digits', 'number', 'Jumlah desimal paling banyak.', 'Mengikuti jenis'],
          ['negative', 'boolean', 'Izinkan angka minus.', 'false'],
          ['prefix', 'string', 'Tulisan di depan angka.', 'Rp untuk uang'],
          ['suffix', 'string', 'Satuan di belakang angka.', '% untuk persen'],
          ...FIELD_PROPS,
        ],
        events: [['update:modelValue', 'number | string | null', 'Nilai baku setelah diketik.']],
        keyboard: FIELD_KEYS,
      },
    ],
    helpers: [
      { name: 'formatRupiah', typeName: '(n, { compact?, digits? }) => string', example: 'formatRupiah(1_000_000) // Rp 1.000.000,00' },
      { name: 'formatQuantity', typeName: '(n, most?) => string', example: 'formatQuantity(1234.5) // 1.234,5' },
      { name: 'formatNumber', typeName: '(n, digits?) => string', example: 'formatNumber(12450) // 12.450' },
      { name: 'formatPercent', typeName: '(n, digits?) => string', example: 'formatPercent(92.4) // 92,4%' },
      { name: 'formatCompact', typeName: '(n) => string', example: 'formatCompact(1_200_000_000) // 1,2 M' },
    ],
  },
  {
    id: 'date-input',
    name: 'DateInput',
    description: 'Tanggal yang diketik 23/12/2026 atau dipilih dari kalender; tersimpan sebagai 2026-12-23.',
    note: 'Setiap field punya kalendernya sendiri. Pada rentang, memilih awal sesudah akhir ikut memindahkan akhirnya.',
    parts: [
      {
        name: 'DateInput',
        summary: 'Satu tanggal.',
        props: [
          ['modelValue', 'string | null', 'Tanggal baku, 2026-12-23.'],
          ['min / max', 'string | null', 'Tanggal paling awal dan paling akhir.'],
          ...FIELD_PROPS,
        ],
        events: [['update:modelValue', 'string | null', 'Tanggal lengkap diketik atau dipilih.']],
        keyboard: [...FIELD_KEYS, ['Escape', 'Tutup kalender.'], ['Tombol panah', 'Jelajahi tanggal di dalam kalender.']],
      },
      {
        name: 'DateRangeInput',
        summary: 'Dari dan sampai.',
        props: [
          ['start / end', 'string | null', 'Dua v-model: v-model:start dan v-model:end.'],
          ['label', 'string · wajib', 'Nama rentang untuk pembaca layar.'],
          ['startLabel / endLabel', 'string', 'Nama kedua field.', 'Dari / Sampai'],
          ['startName / endName', 'string', 'Nama kedua nilai di formulir HTML.'],
          ['min / max', 'string | null', 'Batas rentang.'],
          ['disabled', 'boolean', 'Nonaktifkan keduanya.', 'false'],
          CLASS_PROP,
        ],
        events: [['update:start / update:end', 'string | null', 'Salah satu tanggal berubah.']],
      },
    ],
    helpers: [
      { name: 'showDate', typeName: '(iso) => string', example: 'showDate(\'2026-12-23\') // 23/12/2026' },
      { name: 'readDate', typeName: '(text) => string | null', example: 'readDate(\'5/6/26\') // 2026-06-05' },
    ],
  },
  {
    id: 'search-select',
    name: 'SearchSelect',
    description: 'Pilih satu dari daftar panjang dengan mengetik: pemasok, produk, atau akun.',
    note: 'Untuk data dari server pakai remote: dengarkan search, muat, lalu ganti options. Pilihan yang sudah diambil tetap tampil walau daftarnya berganti.',
    parts: [
      {
        name: 'SearchSelect',
        summary: 'Field pilihan dengan pencarian.',
        props: [
          ['modelValue', 'string | number | null', 'Nilai terpilih dengan v-model.'],
          ['options', 'SearchOption[] · wajib', 'Pilihan: value, label, note, disabled.'],
          ['remote', 'boolean', 'Penyaringan dilakukan server.', 'false'],
          ['busy', 'boolean', 'Pilihan sedang dimuat.', 'false'],
          ['clearable', 'boolean', 'Pilihan bisa dikosongkan.', 'true'],
          ['placeholder', 'string', 'Tulisan saat kosong.', 'Cari atau pilih'],
          ['emptyText', 'string', 'Tulisan saat tidak ada yang cocok.', 'Tidak ditemukan.'],
          ...FIELD_PROPS,
        ],
        events: [['update:modelValue', 'string | number | null', 'Pilihan berubah.'], ['search', 'string', 'Teks yang dicari.']],
        keyboard: [['Ketik', 'Persempit daftar.'], ['↑ / ↓', 'Jelajahi pilihan.'], ['Enter', 'Ambil pilihan.'], ['Escape', 'Tutup daftar tanpa mengubah pilihan.']],
      },
    ],
  },
  {
    id: 'app-toasts',
    name: 'AppToasts',
    description: 'Pesan dan penanda tunggu: bertumpuk di kanan bawah, dengan Memuat data selalu paling bawah.',
    note: 'Pasang AppToasts satu kali di akar aplikasi. Penanda tunggu baru muncul setelah 300 ms dan hilang begitu pekerjaan selesai, jadi tidak pernah menambah waktu muat.',
    parts: [
      { name: 'AppToasts', summary: 'Tumpukan pesan untuk seluruh aplikasi.', props: [['phoneClearance', 'string', 'Ruang untuk bilah bawah di ponsel.', '1rem']], slots: [['wait-icon', 'VNode', 'Pengganti penanda tunggu.']] },
      { name: 'WaitRegion', summary: 'Selubung untuk satu bagian yang sedang diperbarui.', props: [['busy', 'boolean · wajib', 'Bagian ini sedang dimuat.'], ['label', 'string', 'Tulisan penanda.', 'Memuat data…'], CLASS_PROP], slots: [['default', 'VNode', 'Isi yang tetap terbaca.']] },
      { name: 'WaitRing', summary: 'Penanda tunggu AAPM; ukurannya mengikuti kelas atau gaya.' },
      {
        name: 'BusyButton',
        summary: 'Tombol yang menunjukkan pekerjaannya sendiri dan tidak bisa ditekan dua kali.',
        props: [['busy', 'boolean', 'Pekerjaan sedang berjalan.', 'false'], ['type', 'button | submit | reset', 'Jenis tombol.', 'button'], ['variant / size', 'ButtonVariants', 'Sama seperti Button.'], ['disabled', 'boolean', 'Nonaktifkan tombol.', 'false'], CLASS_PROP],
        slots: [['default', 'VNode', 'Tulisan tombol.']],
        keyboard: BUTTON_KEYS,
      },
    ],
    helpers: [
      { name: 'notify', typeName: '{ success, info, warning, blocking }', example: 'notify.success(\'Faktur tersimpan\')' },
      { name: 'waitFor', typeName: '(work, label?) => Promise<T>', example: 'const rows = await waitFor(loadRows())' },
      { name: 'beginWait', typeName: '(label?) => () => void', example: 'const done = beginWait(\'Mengunduh laporan…\')\ndone()' },
    ],
  },
]
