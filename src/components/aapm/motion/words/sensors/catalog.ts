import type { MotionWord } from '../catalog'

/** When to use each word of the `sensors` set, when not to, and the one line that calls it. */
export const SENSORS_WORDS = [
  { id: 'fill-level', group: 'status', name: 'Isi tangki', use: 'Isi silo pakan atau tangki air: permukaannya naik turun ke angka terbaru.', avoid: 'Kemajuan pekerjaan. Pakai Progress.', code: 'setLevel(tank, 0.64, { detail: \'3,2 ton\' })' },
  { id: 'recording', group: 'status', name: 'Sedang merekam', use: 'Catatan suara atau video yang sedang direkam, dengan lamanya.', avoid: 'Pekerjaan yang berjalan sendiri di server. Pakai Beacon.', code: 'useWord(el, recording)' },
  { id: 'voice-level', group: 'status', name: 'Tingkat suara', use: 'Mikrofon sedang mendengar: lima batang mengikuti keras suaranya.', avoid: 'Memutar suara yang sudah direkam. Pakai pemutarnya.', code: 'voiceLevel(el, analyser)' },
  { id: 'favorite', group: 'status', name: 'Tandai favorit', use: 'Menandai flock atau pemasok yang sering dibuka.', avoid: 'Persetujuan atau status resmi. Pakai tombol bertulisan.', code: 'favorite(button, save)' },
  { id: 'lock', group: 'status', name: 'Kunci', use: 'Periode atau catatan yang terkunci, dan saat kuncinya dibuka.', avoid: 'Halaman yang tidak boleh dilihat. Jelaskan hak aksesnya.', code: 'setLock(el, true)' },
  { id: 'signal', group: 'status', name: 'Kekuatan sinyal', use: 'Kekuatan sinyal alat di kandang, dari nol sampai empat batang.', avoid: 'Kecepatan atau persentase. Pakai Meteran.', code: 'setSignal(el, 3)' },
  { id: 'battery', group: 'status', name: 'Baterai', use: 'Sisa baterai sensor atau timbangan, dan saat ia sedang diisi.', avoid: 'Batas pemakaian lain. Pakai Progress.', code: 'setBattery(el, 0.42, charging)' },
  { id: 'heartbeat', group: 'status', name: 'Detak sensor', use: 'Tanda hidup sebuah alat: satu denyut tiap data datang, abu-abu bila lama diam.', avoid: 'Hal yang berjalan tanpa data. Pakai Beacon.', code: 'heartbeat(el).beat()' },
] as const satisfies readonly MotionWord[]
