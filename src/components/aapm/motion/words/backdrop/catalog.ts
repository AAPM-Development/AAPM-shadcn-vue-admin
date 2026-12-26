import type { MotionWord } from '../catalog'

/** When to use each word of the `backdrop` set, when not to, and the one line that calls it. */
export const BACKDROP_WORDS = [
  { id: 'tone-shift', group: 'latar', name: 'Warna berganti', use: 'Banner atau kepala halaman mengambil warna modul yang baru dipilih, dan teks di atasnya tetap terbaca.', avoid: 'Menandai status satu baris. Pakai sorot perubahan.', code: 'setTone(banner, \'--chart-2\')' },
  { id: 'dot-grid', group: 'latar', name: 'Kisi titik', use: 'Latar tenang untuk area kosong atau sisi halaman masuk. Titik di dekat penunjuk menyala.', avoid: 'Di belakang tabel, formulir, atau angka yang harus dibaca.', code: 'useWord(panel, dotGrid)' },
  { id: 'spot-focus', group: 'latar', name: 'Sorot satu hal', use: 'Setelah menyimpan, halaman meredup sebentar kecuali baris yang baru dibuat.', avoid: 'Menahan pengguna sampai ia menutupnya. Untuk itu pakai dialog.', code: 'spotOn(row, { label: \'Faktur 0412 dibuat\' })' },
  { id: 'scrim', group: 'latar', name: 'Tabir kerja', use: 'Satu kartu atau tabel sedang disimpan atau dimuat ulang: isinya meredup dan tidak bisa ditekan sampai selesai.', avoid: 'Menutup seluruh halaman untuk pekerjaan satu kartu.', code: 'scrim(card, saving)' },
  { id: 'ambient', group: 'latar', name: 'Warna dari foto', use: 'Panel di belakang foto kandang atau produk mengambil warna rata-rata fotonya.', avoid: 'Teks kecil berwarna redup di atasnya. Pakai warna teks utama.', code: 'ambientFrom(img, panel)' },
  { id: 'stamp', group: 'latar', name: 'Cap dokumen', use: 'Faktur atau surat mendapat cap LUNAS atau DISETUJUI setelah server mengonfirmasi.', avoid: 'Sebelum server menjawab, dan untuk status yang masih bisa berubah.', code: 'stamp(mark)' },
  { id: 'receipt', group: 'latar', name: 'Struk keluar', use: 'Ringkasan transaksi yang baru tersimpan keluar seperti struk dari mesin kasir.', avoid: 'Daftar panjang atau isi yang dibuka berulang kali.', code: 'printReceipt(slip)' },
  { id: 'focus-dim', group: 'latar', name: 'Redupkan yang lain', use: 'Di kumpulan kecil kartu, yang sedang ditunjuk atau difokus tetap jelas dan yang lain meredup.', avoid: 'Tabel dan daftar panjang. Cukup warna baris saat ditunjuk.', code: '<ul class="mw-focus-dim">…</ul>' },
  { id: 'sheen', group: 'latar', name: 'Kilau terpilih', use: 'Satu kilau melintas sekali di kartu yang baru dipilih: paket, cara bayar, kandang.', avoid: 'Saat ditunjuk atau berulang terus. Kilau bukan tanda terpilih, tetap beri garis tepi dan centang.', code: '<div class="mw-sheen" :data-mw-on="justChosen || undefined">…</div>' },
  { id: 'env-frame', group: 'latar', name: 'Bingkai mode', use: 'Keadaan yang tidak boleh terlupa selama bekerja: mode uji coba, data latihan, luring.', avoid: 'Pesan sekali lewat. Pakai toast atau banner peringatan.', code: 'const stop = envFrame(\'Mode uji coba\')' },
] as const satisfies readonly MotionWord[]
