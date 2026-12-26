import type { MotionWord } from '../catalog'

/** When to use each word of the `typography` set, when not to, and the one line that calls it. */
export const TYPOGRAPHY_WORDS = [
  { id: 'shine-text', group: 'teks', name: 'Teks berkilau', use: 'Satu kata yang baru saja menjadi istimewa, seperti rekor produksi. Kilaunya lewat sekali.', avoid: 'Teks yang sedang menunggu. Pakai Berpikir.', code: '<span class="mw-shine" data-mw-on>…</span>' },
  { id: 'split-flap', group: 'teks', name: 'Papan balik', use: 'Kode pendek yang berganti di layar pantau, seperti nomor truk di gerbang.', avoid: 'Kalimat atau angka uang. Pakai Angka bergulir.', code: 'splitFlap(el, \'BA 9414 LO\')' },
  { id: 'annotate', group: 'teks', name: 'Coretan tangan', use: 'Menarik mata ke satu frasa di halaman cerita atau panduan.', avoid: 'Halaman kerja harian. Pakai lencana atau warna status.', code: 'annotate(el, \'circle\')' },
  { id: 'strike', group: 'teks', name: 'Coret selesai', use: 'Tugas yang selesai di daftar pendek: garisnya melintas dan teksnya meredup.', avoid: 'Data yang dibatalkan. Tulis statusnya dengan kata.', code: '<span class="mw-strike" data-done>…</span>' },
  { id: 'match-mark', group: 'teks', name: 'Tanda hasil cari', use: 'Menandai bagian yang cocok saat orang mengetik di kotak pencarian daftar.', avoid: 'Kecocokan yang bukan huruf per huruf, seperti sinonim.', code: 'markMatches(list, query)' },
  { id: 'placeholder-type', group: 'teks', name: 'Contoh mengetik', use: 'Kotak cari kosong yang memberi contoh apa saja yang bisa diketik.', avoid: 'Kolom formulir biasa. Tulis contohnya sebagai teks bantuan.', code: 'typePlaceholder(input, examples)' },
  { id: 'roll-label', group: 'teks', name: 'Label bergulir', use: 'Tombol di halaman depan yang memperlihatkan kelanjutannya saat ditunjuk.', avoid: 'Tombol simpan dan hapus. Labelnya harus diam.', code: '<span class="mw-roll-label" data-alt="…"><span>…</span></span>' },
  { id: 'arrow-nudge', group: 'teks', name: 'Panah maju', use: 'Tautan yang membawa ke halaman lain: panahnya bergeser sedikit saat ditunjuk.', avoid: 'Tombol yang tidak berpindah halaman.', code: '<a class="mw-arrow">… <svg class="mw-arrow-icon">…</svg></a>' },
  { id: 'live-time', group: 'teks', name: 'Waktu berjalan', use: 'Kapan sesuatu terjadi, seperti "2 menit lalu", yang tetap benar selama halaman terbuka.', avoid: 'Tanggal transaksi dan jurnal. Tulis tanggalnya lengkap.', code: 'useWord(time, liveTime)' },
  { id: 'reveal-secret', group: 'teks', name: 'Buka nilai rahasia', use: 'Nomor rekening atau gaji yang tertutup sampai diminta, lalu tertutup lagi sendiri.', avoid: 'Nilai yang boleh dilihat siapa saja. Tampilkan langsung.', code: 'secret(el, () => fetchAccount())' },
  { id: 'fit-number', group: 'teks', name: 'Angka menyesuaikan', use: 'Angka besar di kartu yang lebarnya berubah: lengkap bila muat, singkat bila tidak.', avoid: 'Tabel dan faktur. Di sana angkanya selalu lengkap.', code: 'fitNumber(el, 1250000, { prefix: \'Rp \' })' },
  { id: 'diff-text', group: 'teks', name: 'Perubahan teks', use: 'Catatan yang baru disunting orang lain: kata yang hilang dan yang baru terlihat sebentar.', avoid: 'Riwayat perubahan yang harus bisa dibaca ulang. Simpan sebagai daftar.', code: 'diffText(el, next)' },
] as const satisfies readonly MotionWord[]
