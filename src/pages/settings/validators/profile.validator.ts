import { z } from 'zod'

export const profileValidator = z.object({
  username: z
    .string()
    .min(2, {
      error: 'Nama pengguna minimal 2 karakter.',
    })
    .max(30, {
      error: 'Nama pengguna maksimal 30 karakter.',
    }),
  email: z
    .email({
      error: 'Pilih email yang akan ditampilkan.',
    }),
  bio: z
    .string()
    .max(160, { error: 'Bio maksimal 160 karakter.' })
    .min(4, { error: 'Bio minimal 4 karakter.' }),
  urls: z
    .array(
      z.object({
        value: z.url({ error: 'Masukkan URL yang valid.' }),
      }),
    )
    .optional(),
})

export type ProfileValidator = z.infer<typeof profileValidator>
