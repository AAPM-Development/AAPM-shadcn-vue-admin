import type { MotionWord } from '../catalog'

/** When to use each word of the `forms` set, when not to, and the one line that calls it. */
export const FORMS_WORDS = [
  { id: 'inline-edit', group: 'form', name: 'Sunting di tempat', use: 'Satu nilai yang sering dibetulkan, seperti nama kandang, tanpa membuka formulir.', avoid: 'Beberapa nilai yang saling bergantung. Buka formulirnya.', code: 'inlineEdit(el, saveName)' },
  { id: 'conditional', group: 'form', name: 'Kolom bersyarat', use: 'Kolom yang hanya perlu bila jawabannya ya, seperti alamat kirim lain.', avoid: 'Kolom yang hampir selalu diisi. Tampilkan saja.', code: 'revealFields(checkbox, region)' },
  { id: 'upload-row', group: 'form', name: 'Baris unggah', use: 'Satu berkas di daftar unggahan: batangnya terisi, lalu centang atau alasan gagalnya.', avoid: 'Berkas kecil yang selesai seketika. Tampilkan hasilnya saja.', code: 'uploadRow(row).progress(0.4)' },
  { id: 'first-error', group: 'form', name: 'Lompat ke kesalahan', use: 'Formulir panjang yang ditolak: orang langsung dibawa ke kolom pertama yang salah.', avoid: 'Formulir satu kolom. Pesannya sudah terlihat.', code: 'useWord(form, firstError)' },
  { id: 'autosave', group: 'form', name: 'Simpan otomatis', use: 'Catatan atau draf yang tidak boleh hilang: tersimpan sendiri dan mengatakannya.', avoid: 'Transaksi yang harus disahkan. Minta orang menekan Simpan.', code: 'autosave(form, saveDraft)' },
  { id: 'unsaved-bar', group: 'form', name: 'Bar belum disimpan', use: 'Halaman pengaturan: bar muncul hanya selama ada yang berbeda.', avoid: 'Formulir yang memang selalu dikirim. Tombolnya tetap terlihat.', code: 'unsavedBar(form, bar)' },
  { id: 'wizard', group: 'form', name: 'Langkah bergeser', use: 'Formulir panjang yang dibagi: isian diperiksa sebelum langkah berikutnya masuk.', avoid: 'Kurang dari enam kolom. Satu halaman lebih cepat.', code: 'wizard(root).next()' },
] as const satisfies readonly MotionWord[]
