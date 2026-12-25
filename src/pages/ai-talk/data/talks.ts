import type { IMessage, TalkMode } from '../types'

export const TALK_MODES: Record<TalkMode, string> = {
  'deep-think': 'Pikir mendalam',
  'online': 'Cari di web',
}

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
