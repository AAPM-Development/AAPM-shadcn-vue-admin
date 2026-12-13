import type { ApiRow, ComponentFamily, KeyRow } from './types'

import { CLASS_PROP, elementProps } from './types'

const INPUT_PROPS: ApiRow[] = [
  ['modelValue', 'string | number', 'Nilai reaktif dengan v-model.'],
  ['defaultValue', 'string | number', 'Nilai awal untuk penggunaan tanpa v-model.'],
  CLASS_PROP,
]

const INPUT_EVENTS: ApiRow[] = [
  ['update:modelValue', 'string | number', 'Nilai setelah diedit. Input teks dan textarea biasanya mengirim string.'],
  ['focus / blur', 'FocusEvent (native)', 'Saat fokus masuk atau meninggalkan field.'],
]

const FORM_CONTROL_PROPS: ApiRow[] = [
  ['id', 'string', 'Pasangkan dengan for pada Label.'],
  ['name', 'string', 'Nama field saat formulir dikirim.'],
  ['required', 'boolean', 'Memerlukan nilai sebelum formulir dikirim.', 'false'],
  ['disabled', 'boolean', 'Nonaktifkan interaksi.', 'false'],
  ['trueValue', 'boolean', 'Nilai representasi aktif.', 'true'],
  ['falseValue', 'boolean', 'Nilai representasi nonaktif.', 'false'],
  ...elementProps('button'),
  CLASS_PROP,
]

const TOGGLE_KEYS: KeyRow[] = [
  ['Tab', 'Pindahkan fokus ke kontrol yang aktif.'],
  ['Spasi', 'Ubah status kontrol yang berfokus.'],
]

export const FORMS: readonly ComponentFamily[] = [
  {
    id: 'input',
    name: 'Input',
    description: 'Terima satu baris teks menggunakan elemen input native dengan gaya AAPM.',
    note: 'Hubungkan Label melalui id. Gunakan aria-describedby untuk petunjuk dan pesan kesalahan. Atribut HTML seperti type, name, required, disabled, readonly, dan placeholder diteruskan ke input.',
    parts: [
      {
        name: 'Input',
        summary: 'Field satu baris dengan nilai yang bisa diikat ke v-model.',
        props: INPUT_PROPS,
        events: INPUT_EVENTS,
        keyboard: [
          ['Tab', 'Masuk atau keluar dari field.'],
          ['Tombol panah', 'Pindahkan kursor sesuai jenis input native.'],
          ['Enter', 'Dapat mengirim form yang menaungi field, mengikuti perilaku browser.'],
        ],
      },
    ],
  },
  {
    id: 'textarea',
    name: 'Textarea',
    description: 'Terima teks beberapa baris untuk catatan atau deskripsi.',
    note: 'Gunakan label yang selalu terlihat. Atribut HTML seperti rows, maxlength, required, dan readonly diteruskan ke textarea.',
    parts: [
      {
        name: 'Textarea',
        summary: 'Field teks beberapa baris dengan v-model.',
        props: INPUT_PROPS,
        events: INPUT_EVENTS,
        keyboard: [
          ['Tab', 'Masuk atau keluar dari field.'],
          ['Enter', 'Tambahkan baris baru.'],
          ['Tombol panah', 'Pindahkan kursor di dalam teks.'],
        ],
      },
    ],
  },
  {
    id: 'label',
    name: 'Label',
    description: 'Beri nama yang terlihat dan aksesibel pada sebuah kontrol formulir.',
    note: 'Isi for dengan id kontrol yang unik. Placeholder boleh memberi contoh input, sementara Label tetap terlihat saat nilai sudah diisi.',
    parts: [
      {
        name: 'Label',
        summary: 'Label native yang menghubungkan teks ke kontrol.',
        props: [
          ['for', 'string', 'Id kontrol yang diberi nama.'],
          ...elementProps('label'),
          CLASS_PROP,
        ],
        slots: [['default', 'VNode', 'Nama kontrol yang terlihat.']],
        keyboard: [['Tab', 'Fokus berpindah ke kontrol yang diberi label sesuai urutan halaman. Label sendiri tidak menerima fokus.']],
      },
    ],
  },
  {
    id: 'checkbox',
    name: 'Checkbox',
    description: 'Pilih sebuah opsi atau tampilkan status sebagian terpilih pada kontrol kelompok.',
    parts: [
      {
        name: 'Checkbox',
        summary: 'Kontrol centang dengan pilihan checked, unchecked, dan indeterminate.',
        props: [
          ['modelValue', 'boolean | indeterminate | null', 'Nilai reaktif dengan v-model.'],
          ['defaultValue', 'boolean | indeterminate', 'Nilai awal tanpa v-model.', 'false'],
          ['value', 'AcceptableValue (Reka UI)', 'Nilai pilihan yang dikirim melalui form.', 'on'],
          ...FORM_CONTROL_PROPS,
        ],
        slots: [['default', '{ modelValue, state }', 'Ganti indikator ketika dicentang atau indeterminate. state bernilai checked, unchecked, atau indeterminate.']],
        events: [['update:modelValue', 'boolean | indeterminate', 'Nilai checkbox setelah berubah.']],
        keyboard: TOGGLE_KEYS,
      },
    ],
  },
  {
    id: 'switch',
    name: 'Switch',
    description: 'Aktifkan atau nonaktifkan pengaturan dua keadaan.',
    note: 'Nama kontrol menjelaskan pengaturan, misalnya “Notifikasi email”. Nama tersebut tetap sama ketika nilai berubah.',
    parts: [
      {
        name: 'Switch',
        summary: 'Sakelar untuk pengaturan yang berlaku saat nilainya berubah.',
        props: [
          ['modelValue', 'boolean | null', 'Nilai reaktif dengan v-model.'],
          ['defaultValue', 'boolean', 'Nilai awal tanpa v-model.', 'false'],
          ['value', 'string', 'Nilai yang dikirim melalui form.', 'on'],
          ...FORM_CONTROL_PROPS,
        ],
        slots: [['thumb', '{ modelValue, checked }', 'Konten tambahan di dalam thumb, misalnya ikon.']],
        events: [['update:modelValue', 'boolean', 'Nilai sakelar setelah berubah.']],
        keyboard: [...TOGGLE_KEYS, ['Enter', 'Ubah status Switch yang memakai tombol bawaan.']],
      },
    ],
  },
]
