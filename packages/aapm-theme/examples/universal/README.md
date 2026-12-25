# Contoh integrasi AAPM Web Kit

Mulai dengan `npm install ./aapm-theme-0.6.0.tgz` di proyek Anda. Jika menggunakan instalasi tanpa Node.js, lewati instalasi npm dan gunakan folder dari ZIP Web Kit.

| Proyek                          | Berkas atau langkah                                                                                                                                                                                                                                                                                            |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React 19 / Next.js              | Salin `App.jsx` ke proyek React. Untuk Next.js App Router, jadikan contoh sebagai Client Component dengan menambah `'use client'` di baris pertama; impor dua CSS di layout root jika konfigurasi Anda mensyaratkannya. Inisialisasi dari `useEffect`, bukan sebelum hidrasi.                                  |
| Svelte 5 / SvelteKit            | Salin `App.svelte`. Pasang paket dan render komponen. `onMount` mengaktifkan Tabs dan Dialog hanya di browser. Gunakan `id` berbeda jika merender lebih dari satu contoh.                                                                                                                                      |
| Angular                         | Salin `aapm-example.component.ts`, lalu impor komponen standalone ke halaman Anda. Daftarkan `@aapm/theme/tokens` dan `@aapm/theme/web` sebagai stylesheet global, misalnya melalui `angular.json` di jalur `node_modules/@aapm/theme/dist/`. `afterNextRender` mengaktifkan interaksi pada browser.           |
| PHP / Laravel / CodeIgniter     | Jalankan `npm exec -- aapm-kit web ./public/aapm`, atau salin folder Web Kit ke `public/aapm`. Taruh `index.php` di `public/` untuk mencoba `php -S 127.0.0.1:8000 -t public`. Pada Blade atau view CodeIgniter, gunakan `<link>` dan `<script>` yang sama, sesuaikan URL aset, lalu salin markup ke template. |
| Halaman masuk (semua backend)   | Salin `sign-in.html` ke sebelah folder `aapm/`. Lihat [Halaman masuk](#halaman-masuk).                                                                                                                                                                                                                         |
| Web statis / CMS / backend lain | Salin `aapm-tokens.css`, `aapm-web.css` dan opsional `aapm-web.js` ke aset publik. Lihat katalog `web/index.html` untuk markup. Integrasi tidak tergantung bahasa backend.                                                                                                                                     |
| Vue / Nuxt                      | Gunakan paket `@aapm/ui-vue` untuk komponen Vue, atau gunakan markup web dan impor `@aapm/theme/web-init` di `onMounted` jika perlu.                                                                                                                                                                           |

CSS `@aapm/theme/web` tidak me-reset halaman, tetapi dua CSS harus dimuat pada dokumen tempat markup dirender. Atur `data-theme="dark"` pada `<html>` untuk mode gelap. Contoh Dialog/Tabs tidak mengirim data; gunakan callback aplikasi untuk validasi dan aksi bisnis.

Untuk proyek **native** yang tidak merender HTML, gunakan `npm exec -- aapm-kit tokens ./design/aapm`. `aapm-native-tokens.json` berisi `colors.light` / `colors.dark`, skala `spacingUnit`, radius, nama font, dan motion. Warna `#RRGGBBAA` menaruh alfa di akhir; konversi sebelum digunakan di API Flutter atau Android yang memakai `AARRGGBB`. Di React Native/Expo, `import { aapm, aapmTheme } from '@aapm/theme/js'`, lalu gunakan `aapmTheme(colorScheme === 'dark' ? 'dark' : 'light')` dan kontrol native. DTCG 2025.10 tersedia di `aapm-design-tokens.json` untuk alat desain dan pipeline token.

## Halaman masuk

`sign-in.html` adalah satu kartu di atas pita AAPM, sama dengan halaman masuk di template Vue. Tanpa WebGL latarnya polos, dan tanpa JavaScript formulirnya tetap terkirim.

| Yang diganti             | Blade                                                                      | CodeIgniter 4                                                              |
| ------------------------ | -------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Alamat aset `./aapm/…`   | `{{ asset('aapm/aapm-words.js') }}`                                        | `<?= base_url('aapm/aapm-words.js') ?>`                                    |
| `action="/masuk"`        | `{{ route('login') }}`                                                     | `<?= site_url('login') ?>`                                                 |
| Token CSRF, dalam `form` | `@csrf`                                                                    | `<?= csrf_field() ?>`                                                      |
| Pesan gagal, atas `form` | `<p class="aapm-web-alert" data-tone="danger" role="alert">…</p>` bila ada | `<p class="aapm-web-alert" data-tone="danger" role="alert">…</p>` bila ada |
| Mode gelap               | `data-theme="dark"` pada `<html>`, dari pilihan yang disimpan aplikasi     | `data-theme="dark"` pada `<html>`, dari pilihan yang disimpan aplikasi     |

Saat formulir dikirim, tombol menampilkan loader dan cahaya berjalan di pita. Jika skrip Anda sendiri yang mengirim (`fetch`, HTMX, Livewire), pasang `data-busy` pada `canvas` dan panggil `AapmWords.setActionState(tombol, 'busy')`, lalu kembalikan setelah ada jawaban. Satu warna aplikasi: `data-tone="--chart-3"` pada `canvas`.

Contoh React, Svelte, dan Angular masing-masing memakai satu gerak dari `@aapm/theme/words` (`ripple`, `magnetic`, `spotlight`) dan melepasnya saat komponen hilang. Daftar atribut dan fungsi ada di [README paket](../../README.md#ribbon-loader-and-motionwords-without-vue).
