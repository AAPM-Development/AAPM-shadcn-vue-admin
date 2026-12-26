import type { MotionWord } from '../catalog'

/** When to use each word of the `entrances` set, when not to, and the one line that calls it. */
export const ENTRANCES_WORDS = [
  { id: 'blur-in', group: 'masuk', name: 'Masuk dari kabur', use: 'Satu judul atau satu gambar pembuka yang menjadi tajam saat pertama terlihat.', avoid: 'Teks isi, daftar, atau apa pun yang berulang. Pakai Naik.', code: 'useWord(title, blurIn)' },
  { id: 'clip-reveal', group: 'masuk', name: 'Singkap tirai', use: 'Gambar atau panel yang dibuka dari satu sisi, sementara isinya diam di tempat.', avoid: 'Teks yang harus segera dibaca.', code: 'clipReveal(photo, { from: \'left\' })' },
  { id: 'hover-card', group: 'masuk', name: 'Kartu intip', use: 'Ringkasan pemasok atau flock saat tautannya ditunjuk atau difokus.', avoid: 'Informasi yang wajib dibaca. Layar sentuh tidak punya tunjuk, jadi tautannya tetap jalan utamanya.', code: 'hoverCard(link, card)' },
  { id: 'coach-mark', group: 'masuk', name: 'Sorot panduan', use: 'Memperkenalkan halaman baru dalam tiga sampai lima langkah pendek.', avoid: 'Menjelaskan layar yang rumit. Sederhanakan layarnya dulu.', code: 'coachMarks(steps).start()' },
  { id: 'carousel', group: 'masuk', name: 'Korsel bertitik', use: 'Beberapa foto kandang di halaman HTML biasa: geser, titik, tombol, dan panah.', avoid: 'Isi yang harus terlihat semua. Pakai kisi.', code: 'useWord(root, carousel)' },
  { id: 'sheet-stack', group: 'masuk', name: 'Lembar bertumpuk', use: 'Panel kedua yang dibuka dari panel pertama: yang di bawah mundur selangkah.', avoid: 'Lebih dari tiga lapis. Pindahkan ke halaman sendiri.', code: 'useWord(stack, stackSheets)' },
  { id: 'empty-state', group: 'masuk', name: 'Keadaan kosong', use: 'Daftar yang belum punya isi: gambarnya tergores sekali, lalu ajakan pertamanya muncul.', avoid: 'Hasil pencarian kosong yang sering muncul. Tampilkan teksnya langsung.', code: 'useWord(empty, emptyState)' },
  { id: 'curtain', group: 'masuk', name: 'Tirai pembuka', use: 'Aplikasi yang butuh waktu untuk mulai: penutup terangkat ketika semuanya siap.', avoid: 'Pindah halaman di dalam aplikasi. Pakai Garis halaman.', code: 'curtain(cover, app.ready)' },
  { id: 'nudge', group: 'masuk', name: 'Dialog menolak', use: 'Dialog yang harus dijawab: tekan di luar tidak menutupnya, ia berdenyut sekali.', avoid: 'Dialog yang boleh ditinggalkan. Biarkan ia tertutup.', code: 'useWord(dialog, refuseDismiss)' },
  { id: 'stagger-from', group: 'masuk', name: 'Riak dari titik', use: 'Kisi yang terisi mulai dari sel yang ditekan.', avoid: 'Tabel dan daftar panjang yang dibaca dari atas.', code: 'staggerFrom(cells, pressed)' },
  { id: 'details', group: 'masuk', name: 'Rincian asli', use: 'Tanya jawab atau catatan tambahan memakai elemen details milik browser.', avoid: 'Rincian baris tabel. Pakai Baris membuka.', code: 'useWord(el, details)' },
] as const satisfies readonly MotionWord[]
