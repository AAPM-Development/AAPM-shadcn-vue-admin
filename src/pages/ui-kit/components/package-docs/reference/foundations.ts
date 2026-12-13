import type { ComponentFamily } from './types'

import { BUTTON_KEYS, CLASS_PROP, elementProps } from './types'

export const FOUNDATIONS: readonly ComponentFamily[] = [
  {
    id: 'button',
    name: 'Button',
    description: 'Jalankan aksi atau gunakan asChild untuk memberi gaya tombol pada tautan.',
    note: 'Di dalam form, atur type="button" untuk aksi biasa dan type="submit" untuk pengiriman. Beri nama aksesibel pada tombol yang hanya menampilkan ikon.',
    parts: [
      {
        name: 'Button',
        summary: 'Tombol dengan varian, ukuran, dan dukungan komposisi.',
        props: [
          ['variant', 'default | secondary | outline | ghost | link | destructive', 'Gaya berdasarkan kepentingan aksi.', 'default'],
          ['size', 'default | xs | sm | lg | icon | icon-xs | icon-sm | icon-lg', 'Ukuran tombol. Pilihan icon memberi area persegi.', 'default'],
          ...elementProps('button'),
          CLASS_PROP,
        ],
        slots: [['default', 'VNode', 'Label dan ikon, atau satu elemen ketika asChild aktif.']],
        events: [['click', 'MouseEvent (native)', 'Diteruskan ke elemen interaktif yang dirender.']],
        keyboard: [...BUTTON_KEYS, ['Enter', 'Ikuti tautan saat elemen yang dirender adalah a.']],
      },
    ],
    helpers: [{ name: 'buttonVariants', typeName: 'ButtonVariants', example: 'buttonVariants({ variant: \'outline\', size: \'sm\' })' }],
  },
  {
    id: 'alert',
    name: 'Alert',
    description: 'Tampilkan pesan penting dengan judul dan penjelasan yang dapat dibaca pembaca layar.',
    note: 'Alert memakai role="alert". Gunakan untuk pesan yang perlu diumumkan segera dan letakkan aksi lanjutan pada tombol tersendiri.',
    parts: [
      {
        name: 'Alert',
        summary: 'Wadah pesan dengan pengumuman kepada teknologi bantu.',
        props: [
          ['variant', 'default | destructive', 'Gunakan destructive untuk pesan kesalahan.', 'default'],
          CLASS_PROP,
        ],
        slots: [['default', 'VNode', 'Ikon opsional, AlertTitle, dan AlertDescription.']],
      },
      {
        name: 'AlertTitle',
        summary: 'Judul pendek yang menyebutkan apa yang terjadi.',
        props: [CLASS_PROP],
        slots: [['default', 'VNode', 'Judul pesan.']],
      },
      {
        name: 'AlertDescription',
        summary: 'Rincian pesan atau petunjuk untuk memulihkan keadaan.',
        props: [CLASS_PROP],
        slots: [['default', 'VNode', 'Isi pesan dan langkah yang dapat diambil.']],
      },
    ],
    helpers: [{ name: 'alertVariants', typeName: 'AlertVariants', example: 'alertVariants({ variant: \'destructive\' })' }],
  },
  {
    id: 'avatar',
    name: 'Avatar',
    description: 'Tampilkan foto profil dengan inisial sebagai fallback ketika foto belum tersedia.',
    note: 'Beri alt bila gambar membawa identitas yang belum tertulis di sekitarnya. Saat nama sudah terlihat di sebelah avatar, alt kosong dan inisial yang disembunyikan dari pembaca layar mencegah pengulangan.',
    parts: [
      {
        name: 'Avatar',
        summary: 'Wadah lingkaran yang berbagi status gambar dengan fallback.',
        props: [CLASS_PROP],
        slots: [['default', 'VNode', 'AvatarImage dan AvatarFallback.']],
      },
      {
        name: 'AvatarImage',
        summary: 'Menampilkan gambar setelah berhasil dimuat.',
        props: [
          ['src', 'string · wajib', 'Alamat aset gambar.'],
          ['referrerPolicy', 'ImgHTMLAttributes["referrerpolicy"]', 'Kebijakan pengiriman Referer untuk gambar.'],
          ['crossOrigin', 'ImgHTMLAttributes["crossorigin"]', 'Mode CORS ketika memuat gambar.'],
          ...elementProps('img'),
        ],
        slots: [['default', 'VNode', 'Konten ketika memakai elemen pengganti. Elemen img standar tidak merender anak.']],
        events: [['loadingStatusChange', 'idle | loading | loaded | error', 'Status pemuatan gambar. Di template, gunakan @loading-status-change.']],
      },
      {
        name: 'AvatarFallback',
        summary: 'Mengisi tempat gambar dengan inisial atau ikon.',
        props: [
          ['delayMs', 'number', 'Tunda fallback dengan nilai positif, dalam milidetik. Tampil langsung jika tidak diisi.'],
          ...elementProps('span'),
          CLASS_PROP,
        ],
        slots: [['default', 'VNode', 'Konten pengganti jika foto belum berhasil dimuat.']],
      },
    ],
  },
  {
    id: 'badge',
    name: 'Badge',
    description: 'Beri label singkat untuk kategori, status, atau metadata.',
    parts: [
      {
        name: 'Badge',
        summary: 'Label ringkas dengan beberapa varian visual.',
        props: [
          ['variant', 'default | secondary | outline | destructive', 'Gaya label berdasarkan perannya.', 'default'],
          ...elementProps('div'),
          CLASS_PROP,
        ],
        slots: [['default', 'VNode', 'Label dan ikon opsional.']],
        keyboard: [
          ['Tab', 'Badge biasa tidak masuk urutan fokus. Bila dirender sebagai tautan, Tab memfokuskan tautan.'],
          ['Enter', 'Ikuti tautan bila Badge dirender sebagai elemen a dengan href.'],
        ],
      },
    ],
    helpers: [{ name: 'badgeVariants', typeName: 'BadgeVariants', example: 'badgeVariants({ variant: \'outline\' })' }],
  },
  {
    id: 'card',
    name: 'Card',
    description: 'Kelompokkan judul, isi, dan aksi dalam satu permukaan.',
    note: 'Card bersifat struktural. CardTitle merender h3, jadi tempatkan kartu pada bagian halaman dengan hierarki judul yang sesuai. Letakkan aksi di tombol atau tautan.',
    parts: [
      {
        name: 'Card',
        summary: 'Wadah utama dengan batas dan permukaan kartu.',
        props: [CLASS_PROP],
        slots: [['default', 'VNode', 'Header, isi, dan footer kartu.']],
      },
      {
        name: 'CardHeader',
        summary: 'Area judul, deskripsi, dan aksi kontekstual.',
        props: [CLASS_PROP],
        slots: [['default', 'VNode', 'CardTitle, CardDescription, dan CardAction.']],
      },
      {
        name: 'CardTitle',
        summary: 'Memberi gaya untuk judul kartu.',
        props: [CLASS_PROP],
        slots: [['default', 'VNode', 'Teks atau isi heading.']],
      },
      {
        name: 'CardDescription',
        summary: 'Keterangan singkat di bawah judul.',
        props: [CLASS_PROP],
        slots: [['default', 'VNode', 'Teks pendukung judul.']],
      },
      {
        name: 'CardAction',
        summary: 'Menempatkan aksi kontekstual di sisi header.',
        props: [CLASS_PROP],
        slots: [['default', 'VNode', 'Tombol atau tautan aksi.']],
        keyboard: BUTTON_KEYS,
      },
      {
        name: 'CardContent',
        summary: 'Area utama untuk informasi, daftar, atau form.',
        props: [CLASS_PROP],
        slots: [['default', 'VNode', 'Isi utama kartu.']],
      },
      {
        name: 'CardFooter',
        summary: 'Area terakhir untuk tindakan atau ringkasan.',
        props: [CLASS_PROP],
        slots: [['default', 'VNode', 'Aksi lanjutan atau informasi penutup.']],
      },
    ],
  },
  {
    id: 'separator',
    name: 'Separator',
    description: 'Pisahkan kelompok konten dengan garis horizontal atau vertikal.',
    parts: [
      {
        name: 'Separator',
        summary: 'Pemisah visual dengan pilihan semantik.',
        props: [
          ['orientation', 'horizontal | vertical', 'Arah garis pemisah.', 'horizontal'],
          ['decorative', 'boolean', 'Gunakan false jika pemisah perlu masuk ke pohon aksesibilitas sebagai separator.', 'true'],
          ...elementProps('div'),
          CLASS_PROP,
        ],
      },
    ],
  },
]
