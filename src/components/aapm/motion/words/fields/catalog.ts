import type { MotionWord } from '../catalog'

/** When to use each word of the `fields` set, when not to, and the one line that calls it. */
export const FIELDS_WORDS = [
  { id: 'rating', group: 'form', name: 'Bintang nilai', use: 'Menilai mutu telur atau layanan pemasok dengan satu sampai lima bintang.', avoid: 'Nilai yang harus dijelaskan. Minta kalimat, bukan bintang.', code: 'useWord(fieldset, rating)' },
  { id: 'tag-input', group: 'form', name: 'Tag masuk keluar', use: 'Beberapa kata pendek dalam satu kolom, seperti jenis pakan atau label dokumen.', avoid: 'Pilihan yang sudah tetap. Pakai kotak centang.', code: 'tagInput(root, { onChange })' },
  { id: 'peek-password', group: 'form', name: 'Intip sandi', use: 'Kolom sandi: orang bisa memeriksa ketikannya, dan sandinya tertutup lagi sendiri.', avoid: 'Kode sekali pakai. Tampilkan angkanya langsung.', code: 'peekPassword(input, button)' },
  { id: 'field-check', group: 'form', name: 'Kolom diperiksa', use: 'Isian yang diperiksa server, seperti kode pemasok yang harus unik.', avoid: 'Pemeriksaan yang bisa dilakukan di halaman. Tunjukkan hasilnya langsung.', code: 'fieldState(field, \'invalid\', \'Kode sudah dipakai\')' },
  { id: 'char-limit', group: 'form', name: 'Batas huruf', use: 'Catatan dengan panjang terbatas: cincin terisi dan sisa huruf terlihat menjelang batas.', avoid: 'Kolom pendek seperti nama. Batasnya jarang tercapai.', code: 'useWord(textarea, charLimit)' },
  { id: 'auto-grow', group: 'form', name: 'Kolom tumbuh', use: 'Catatan bebas yang panjangnya tidak tentu: kolom setinggi isinya.', avoid: 'Naskah panjang. Beri ruang tetap yang bisa digulir.', code: 'useWord(textarea, autoGrow)' },
  { id: 'clearable', group: 'form', name: 'Tombol kosongkan', use: 'Kotak cari dan saringan yang sering dikosongkan.', avoid: 'Kolom formulir yang wajib diisi.', code: 'useWord(input, clearable)' },
  { id: 'check-mixed', group: 'form', name: 'Centang sebagian', use: 'Pilih semua di atas daftar: penuh, sebagian, atau kosong dalam satu goresan.', avoid: 'Satu kotak centang tunggal. Pakai Centang.', code: 'selectAll(master, boxes)' },
] as const satisfies readonly MotionWord[]
