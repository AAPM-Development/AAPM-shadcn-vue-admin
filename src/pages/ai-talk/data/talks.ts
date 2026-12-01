import type { IMessage } from '../types'

export const exampleTalks: IMessage[] = [
  {
    role: 'system',
    content: `Halo, saya asisten demo. Ada yang bisa saya bantu?`,
  },
  {
    role: 'user',
    content: 'Halo, kamu siapa?',
  },
  {
    role: 'system',
    content: `Ini demo tampilan chat. Asisten AI belum terhubung ke layanan model, jadi jawaban di sini hanya contoh.`,
  },
]
