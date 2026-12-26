import type { MotionWord } from '../catalog'

/** When to use each word of the `manipulate` set, when not to, and the one line that calls it. */
export const MANIPULATE_WORDS = [
  { id: 'wheel-picker', group: 'sentuh', name: 'Roda pilih', use: 'Memilih jam atau jumlah dari deret pendek di ponsel, dengan satu ibu jari.', avoid: 'Deret yang panjang atau yang harus dicari. Pakai daftar dengan pencarian.', code: 'wheelPicker(list, { onChange })' },
  { id: 'swipe-tabs', group: 'sentuh', name: 'Usap antar panel', use: 'Dua sampai lima panel setara di ponsel yang dipindah dengan usapan, seiring jari.', avoid: 'Panel yang isinya sendiri bergeser ke samping.', code: 'swipePanes(track, { onChange })' },
  { id: 'swipe-back', group: 'sentuh', name: 'Usap kembali', use: 'Halaman rincian di ponsel yang didorong pergi dari tepi kiri.', avoid: 'Satu-satunya jalan kembali. Tombol kembali tetap ada.', code: 'swipeBack(page, goBack)' },
  { id: 'pan-zoom', group: 'sentuh', name: 'Geser dan perbesar', use: 'Denah kandang atau diagram yang perlu dilihat dekat di tempatnya.', avoid: 'Foto biasa. Pakai Perbesar foto.', code: 'panZoom(frame, plan)' },
  { id: 'drag-select', group: 'sentuh', name: 'Pilih dengan seret', use: 'Memilih banyak foto atau kotak sekaligus dengan satu bingkai.', avoid: 'Daftar baris di ponsel. Pakai kotak centang dan Bar pilihan.', code: 'dragSelect(grid, { onChange })' },
  { id: 'kanban', group: 'sentuh', name: 'Pindah kolom', use: 'Pekerjaan yang berpindah tahap, dari rencana ke jalan ke selesai.', avoid: 'Status yang hanya boleh berubah lewat persetujuan. Pakai tombol.', code: 'dragBetween(board, { onMove })' },
  { id: 'snap-corner', group: 'sentuh', name: 'Menempel ke sudut', use: 'Tombol bantuan melayang yang boleh dipindah agar tidak menutupi isi.', avoid: 'Tombol utama halaman. Tempatnya harus tetap.', code: 'useWord(button, snapCorner)' },
] as const satisfies readonly MotionWord[]
