import type { MotionWord } from '../catalog'

/** When to use each word of the `pointer` set, when not to, and the one line that calls it. */
export const POINTER_WORDS = [
  { id: 'compare', group: 'sentuh', name: 'Banding geser', use: 'Dua foto dari tempat yang sama, sebelum dan sesudah, dibandingkan dengan satu garis yang digeser.', avoid: 'Dua gambar yang sudut pandangnya berbeda. Taruh bersebelahan.', code: 'useWord(root, compare)' },
  { id: 'lens', group: 'sentuh', name: 'Kaca pembesar', use: 'Melihat detail kecil di foto, seperti bercak di kulit telur, tanpa meninggalkan halaman.', avoid: 'Foto yang ingin dilihat utuh. Pakai Perbesar foto.', code: 'useWord(photo, lens)' },
  { id: 'resize-panels', group: 'sentuh', name: 'Pembagi geser', use: 'Daftar dan rincian bersebelahan yang lebarnya diatur sendiri oleh pemakainya.', avoid: 'Layar ponsel. Tampilkan satu panel setiap kali.', code: 'splitter(handle, { min: 160 })' },
  { id: 'hover-pill', group: 'sentuh', name: 'Sorot mengikuti', use: 'Menu atau daftar pendek: satu sorotan meluncur ke butir yang sedang ditunjuk.', avoid: 'Menandai butir yang terpilih. Pakai Pil bergeser.', code: 'useWord(list, hoverPill)' },
  { id: 'focus-glide', group: 'sentuh', name: 'Fokus meluncur', use: 'Halaman yang banyak dipakai lewat papan ketik: cincin fokus terlihat berpindah.', avoid: 'Pengganti cincin bawaan. Tanpa skrip, cincin bawaan tetap ada.', code: 'focusGlide()' },
  { id: 'scrub-number', group: 'sentuh', name: 'Geser angka', use: 'Angka yang sering dicoba-coba, seperti jatah pakan: geser labelnya, nilainya ikut.', avoid: 'Angka yang harus tepat sejak awal, seperti nominal faktur.', code: 'scrubNumber(label, input)' },
  { id: 'lift', group: 'sentuh', name: 'Kartu terangkat', use: 'Kartu yang bisa ditekan: terangkat sedikit saat ditunjuk atau difokus.', avoid: 'Kartu yang hanya menampilkan angka. Yang terangkat harus bisa ditekan.', code: '<a class="mw-lift">…</a>' },
  { id: 'long-press', group: 'sentuh', name: 'Tekan lama', use: 'Menu tambahan sebuah baris di ponsel: cincin terisi di ujung jari, lalu menunya terbuka.', avoid: 'Satu-satunya jalan ke sebuah aksi. Sediakan juga tombol menu.', code: 'longPress(row, openMenu)' },
] as const satisfies readonly MotionWord[]
