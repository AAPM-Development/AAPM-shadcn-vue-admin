export type ApiRow = [name: string, type: string, description: string, defaultValue?: string]
export type KeyRow = [keys: string, description: string]

export interface ComponentPart {
  name: string
  summary: string
  props?: readonly ApiRow[]
  slots?: readonly ApiRow[]
  events?: readonly ApiRow[]
  keyboard?: readonly KeyRow[]
}

export interface ComponentFamily {
  id: string
  name: string
  description: string
  parts: readonly ComponentPart[]
  helpers?: readonly { name: string, typeName: string, example: string }[]
  note?: string
}

export const CLASS_PROP: ApiRow = ['class', 'HTMLAttributes["class"]', 'Kelas tambahan untuk elemen.']

export function elementProps(tag: string): ApiRow[] {
  return [
    ['as', 'string | Component', 'Elemen atau komponen yang dirender.', tag],
    ['asChild', 'boolean', 'Terapkan atribut dan perilaku ke satu anak langsung.', 'false'],
  ]
}

export const BUTTON_KEYS: KeyRow[] = [
  ['Tab', 'Pindahkan fokus ke tombol yang aktif.'],
  ['Enter / Spasi', 'Aktifkan tombol yang berfokus.'],
]
