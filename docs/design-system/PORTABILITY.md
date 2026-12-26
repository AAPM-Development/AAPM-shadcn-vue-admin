# Distribusi dan batas reuse AAPM

## Mulai dalam satu langkah

**Tanpa npm:** ekstrak ZIP Web Kit lalu buka `web/index.html`. Katalog sudah menyertakan pratinjau interaktif, pencarian, mode gelap, dan unduhan kode HTML. Salin `aapm-tokens.css`, `aapm-web.css`, serta `aapm-web.js` jika perlu, ke folder aset aplikasi.

**Dengan npm:** dari proyek konsumen yang memegang tarball:

```sh
npm install ./aapm-theme-0.6.0.tgz
npm exec -- aapm-kit web ./public/aapm
```

Buka `public/aapm/web/index.html`. Installer tidak menimpa folder yang sudah ada atau mengubah file aplikasi. Jika proyek memakai bundler, cukup instal paket dan gunakan import CSS di bawah; langkah salin aset tidak wajib. Gunakan [contoh React, Svelte, Angular, dan PHP](../../packages/aapm-theme/examples/universal/README.md) untuk memulai.

## Arsitektur

```text
AAPM Ecosystem (brand) → snapshot token di repo → primitive → semantic → component
                                                     │
               ┌─────────────────────────────────────┴──────────────────────────┐
               ▼                                                                ▼
 @aapm/theme                                                         @aapm/ui-vue
 CSS tokens · HTML/CSS · Bootstrap · Tailwind · JS · JSON             Vue 3.5+ · Reka UI · CSS siap pakai
               │                                                                │
               └───────────────── /ui-kit: preview + kode yang sama ────────────┘
                                                │
                                    Galeri pola ERP
                           Komposisi contoh, bukan bagian dari paket
```

`src/assets/tokens/` adalah sumber token runtime. Jangan sunting `packages/aapm-theme/dist/` dengan tangan. Untuk web portabel, `packages/aapm-theme/src/web.css` berisi gaya kelas `aapm-web-*`, dan `src/web/` di paket tersebut berisi fragmen HTML serta metadata. Build menggunakan fragmen yang sama dengan pratinjau dan tombol salin di katalog. Perilaku standar datang dari elemen HTML seperti `select` dan `details`; validasi, akses, data, dan aksi bisnis tetap berada di aplikasi konsumen.

Paket Vue mengekspor keluarga yang tercantum di [katalog Vue](../../packages/aapm-ui-vue/README.md), bukan semua file di `src/components/`. Paket tidak bergantung pada router, store, alias aplikasi, atau Tailwind di konsumen. CSS Vue adalah stylesheet global; untuk halaman yang perlu menjaga reset milik aplikasi, gunakan adapter HTML/CSS portabel. Jangan memuat semua adapter sekaligus.

## Pilih jalur integrasi

| Konsumen                                              | Artefak                                                                   | Yang dipakai ulang                                                                                                                      |
| ----------------------------------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Vue 3.5+ / Nuxt                                       | `@aapm/ui-vue` + `@aapm/ui-vue/styles.css`                                | Kerangka aplikasi, daftar, formulir, pesan tunggu, komponen, tipe TypeScript                                                            |
| HTML / Blade / CodeIgniter / React / Svelte / Angular | `@aapm/theme/tokens` + `@aapm/theme/web`; opsional `@aapm/theme/web-init` | 28 komponen HTML untuk kerangka aplikasi, daftar, formulir, navigasi, data, status, dan overlay. Gunakan sintaks template stack tujuan. |
| Pita dan MotionWords di semua stack web               | `@aapm/theme/words` + `/words.css`; tanpa bundler `aapm-words.js`         | Pita dan gerak template Vue lewat atribut `data-aapm-ribbon` / `data-aapm-word` atau fungsi, tanpa memuat Vue                           |
| Bootstrap 5.3                                         | `@aapm/theme/bootstrap` (setelah Bootstrap); opsi Sass `@aapm/theme/scss` | Styling; Bootstrap tetap memiliki perilaku komponen                                                                                     |
| Tailwind 4 / 3                                        | `@aapm/theme/tailwind` / `@aapm/theme/tailwind-preset` + CSS tema         | Nama utility dan token; bukan paket React atau Svelte                                                                                   |
| React Native / Expo                                   | `@aapm/theme/react-native`; nilai saja: `@aapm/theme/js`                  | Tema, loader, tekan, goyang, morph, angka bergulir, sheet, dan pita diam                                                                |
| Jetpack Compose, SwiftUI, Flutter, WPF                | `aapm-kit native <platform> <folder>` (`@aapm/theme/native/*`)            | Kode sumber tema dan gerak dalam bahasa platform, dengan panduan di tiap folder                                                         |
| Native lain                                           | `@aapm/theme/native-tokens`                                               | JSON berisi warna sRGB, skala jarak, radius, nama font, dan motion. Pakai kontrol native.                                               |
| Alat desain dan build token                           | `@aapm/theme/design-tokens`                                               | DTCG 2025.10; `@aapm/theme/json` tetap ada untuk integrasi lama.                                                                        |
| ERP, autentikasi, atau chart                          | Galeri dan kontrak `src/design-system/contracts/`                         | Referensi desain dan komposisi; aturan domain, izin, dan API tetap milik produk                                                         |

### Salin komponen web

Di konsumen dengan bundler:

```js
import '@aapm/theme/tokens'
import '@aapm/theme/web'
// Untuk kerangka aplikasi, field angka dan tanggal, baris dokumen, pesan, Tabs, dan Dialog. Jalankan setelah mount bila memakai hidrasi.
void import('@aapm/theme/web-init')
```

Tanpa bundler, muat `aapm-tokens.css` dulu, lalu `aapm-web.css`, dan muat `aapm-web.js` dengan `defer` jika perlu. Pilih contoh di `/ui-kit#lintas-stack` atau `dist/web/index.html`. Mode gelap mengikuti atribut `data-theme="dark"`, kelas `dark`, atau (untuk Bootstrap) `data-bs-theme="dark"` pada `<html>`. Pilih satu mekanisme dan biarkan aplikasi menyimpan pilihan tema. CSS web tidak mengubah reset, font global, atau layout halaman aplikasi; token mewariskan nilai desain via custom properties.

**Kerangka dan formulir:** `app-frame.html`, `list-card.html`, `stat.html`, `form-layout.html`, `number-field.html`, `date-field.html`, `line-items.html`, dan `toast.html` membentuk satu halaman aplikasi utuh. Field angka tampil `1.000.000,00` dan mengirim `1000000`; field tanggal tampil `23/12/2026` dan mengirim `2026-12-23`. Dengarkan `aapm-change` untuk nilai bakunya di `detail.value`. Baris dan field yang ditambahkan belakangan aktif sendiri.

**Tabs:** Bagian `data-aapm-tab-list` dan panel `data-aapm-panel` adalah anak langsung `data-aapm-tabs`. ID/value key di `data-aapm-tab` dan `data-aapm-panel` harus berpasangan. Gunakan `data-aapm-value` untuk memilih panel; event `aapm-change` dalam bentuk `detail.value` dikirim hanya oleh interaksi pengguna. Dengan JavaScript mati semua panel masih terbaca.

**Dialog:** Trigger `<button type="button" data-aapm-show-dialog="id-unik">` menunjuk ke `<dialog id="id-unik" data-aapm-dialog>`. Gunakan `aria-labelledby`/`aria-describedby` untuk konteks. `<form method="dialog">`, `Escape`, dan `dialog.returnValue` mengikuti native HTML; tangani event `close` untuk aksi aplikasi. Jika aksi wajib berfungsi tanpa JS, sediakan halaman alternatif.

**Pita, loader, dan gerak:** Halaman dari server cukup memakai atribut: `<canvas data-aapm-ribbon>` di belakang isi induknya, `data-aapm-word="ripple"` pada tombol. Bagian yang diganti HTMX, Turbo, atau Livewire ikut aktif dan dilepas sendiri; `startAapmWords()` mengembalikan fungsi untuk menghentikan semuanya. Di React, Svelte, atau Angular panggil fungsinya dan jalankan nilai kembaliannya saat komponen hilang. Inti sekitar 24 kB gzip; set ketiga (`aapm-words-more.js`, 63 kB) hanya diunduh halaman yang memakainya, dan dengan bundler hanya kata yang diimpor yang ikut; anime.js (31 kB) baru diunduh oleh gerak yang memerlukannya. `RollingNumber` dan komponen Morph berbentuk `.vue` hanya ada di template Vue. Contoh halaman masuk: [`sign-in.html`](../../packages/aapm-theme/examples/universal/README.md#halaman-masuk).

Untuk integrasi berbasis alat, gunakan `@aapm/theme/web-recipes` untuk data katalog atau `@aapm/theme/web-examples/<id>.html` untuk fragmen. Berikan ID yang unik saat satu pola dirender lebih dari sekali. Ubah token semantik atau kelas kustom, bukan file build.

**Livewire:** beri `wire:ignore` pada pita dan pada setiap input nominal, lalu ambil angkanya dari `aapm-change`. `wire:model` membaca teks yang tampil (`1.000.000,00`), bukan angkanya. Input tanggal boleh memakai `wire:model`. Contohnya ada di [README paket](../../packages/aapm-theme/README.md#ribbon-loader-and-motionwords-without-vue).

**Sudah dicoba di aplikasi nyata:** Laravel 13 dengan Livewire 4, CodeIgniter 4.7 dengan Bootstrap 5.3, dan Next.js 16, masing-masing di Chromium, Firefox, dan WebKit (mesin Safari).

### Aplikasi native

```sh
npm exec -- aapm-kit native compose ./app/src/main/kotlin/id/co/aapm/theme
```

Platform: `compose`, `flutter`, `react-native`, `swiftui`, `wpf`. Angka dibuat dari sumber yang sama dengan web: token, `motion.json`, `kit.json`, garis ikon, dan solver pegas. Kode kit di `packages/aapm-theme/src/native/` adalah berkas biasa yang disalin apa adanya. Setiap bagian mengikuti setelan gerak perangkat dan menggantinya dengan pudar singkat.

Tidak semua platform sama. Tabel lengkap ada di [README paket](../../packages/aapm-theme/README.md#native-apps-compose-swiftui-flutter-wpf); yang perlu diketahui sebelum memilih:

- **Pita** memakai shader web hanya di Android 13+ dan SwiftUI (Metal). Android 10 sampai 12 dan Flutter bergerak tanpa serat halus. React Native dan WPF diam.
- **WPF** tidak punya pegas fisik; kurvanya diambil dari solver, dan sheet tidak bisa ditarik.
- **Belum ada kit yang dicoba di ponsel fisik.** Compose, Flutter, dan React Native (Expo) berjalan di emulator Android 15. SwiftUI dikompilasi dan diuji di simulator iPhone oleh `.github/workflows/native.yml`. Flutter dan React Native belum dicoba di iOS.

### Gunakan token di luar browser

```sh
npm exec -- aapm-kit tokens ./design/aapm
```

Gunakan `aapm-native-tokens.json` dengan parser JSON platform Anda; warna `#RRGGBBAA` menaruh alfa terakhir, bukan `AARRGGBB`. Skala jarak dan radius tidak berunit di JSON native; map ke dp/pt untuk platform tujuan, bukan ukuran fisik layar. Untuk pipeline desain gunakan `aapm-design-tokens.json`, misalnya pada Style Dictionary dengan `usesDtcg: true`. File dan unduhan lokal tersedia di `/ui-kit#ekspor-token`.

## Kontrak rilis

- Publik: `exports` di `package.json`, prop/event/slot yang terdokumentasi, token semantik yang dikonsumsi adapter, dan kelas/atribut pada contoh HTML. Jangan mengimpor path internal atau mengandalkan struktur DOM privat Vue.
- Untuk perubahan kompatibel, perluas kontrak secara aditif. Deprekasi sebelum mengganti nama token, kelas, atau prop. Perubahan perilaku yang tidak kompatibel perlu versi dan catatan migrasi.
- Versi `@aapm/theme` 0.5.0 dan `@aapm/ui-vue` 0.2.0 menambah kerangka, daftar, formulir, dan pesan tunggu secara aditif. Tidak ada nama lama yang dihapus.
- Versi `@aapm/theme` 0.6.0 menambah `./words`, `./words.css`, `./brand/*`, `./react-native`, `./native/*`, dan `aapm-kit native` secara aditif. `aapm-kit web` kini juga menyalin font, lockup, dan berkas gerak.
- Promosikan komponen ke permukaan paket setelah contohnya berjalan di konsumen tanpa adapter app, termasuk kondisi fokus, variasi tema, konten panjang, dan state yang relevan. Komponen di galeri saja belum dianggap API publik.
- Sebelum rilis, jalankan `pnpm lint`, `pnpm test:run`, `pnpm build`, dan `pnpm test:stacks`. Jika token atau fragmen berubah, jalankan `pnpm theme:build` dan sertakan `dist` yang dihasilkan. `pnpm test:packages` menguji kontrak tarball dan build seluruh contoh Vue; `pnpm test:stacks` juga menjalankan konsumen React, Svelte, Angular, PHP (jika CLI tersedia), pita dan MotionWords dengan dan tanpa bundler, contoh halaman masuk, katalog offline, serta ekspor Style Dictionary. Chromium untuk tes ini disimpan di folder cache sendiri (`aapm-smoke-browsers`), bukan di folder Playwright bersama. Gunakan Node.js 22.22.3+ pada cabang 22, 24.15.0+ pada cabang 24, atau 26+ untuk matriks Angular.
- Set `AAPM_ARTIFACT_DIR` ke direktori baru untuk menghasilkan tarball, `web-kit/`, dan `tokens/` setelah tes lulus. Workflow **Check** yang dipicu manual mengunggah folder tersebut sebagai artefak; tidak ada publikasi otomatis ke npm. Kedua paket memakai `publishConfig.access: restricted`.

## Belum termasuk

Lapisan web menggunakan standar DOM/CSS modern, bukan custom element. Kerangka aplikasinya HTML biasa, sehingga routing dan izin tetap diatur aplikasi konsumen. Setup dan SSR perlu mengikuti aturan stack tujuan. Aplikasi native mendapat token dan kit gerak kecil, bukan komponen HTML atau pola ERP, dan katalog tidak menggantikan validasi perangkat, pembaca layar, atau browser yang ditargetkan tiap produk. Pola ERP, data grid interaktif lanjutan, dan aturan bisnis tetap di tingkat aplikasi.
