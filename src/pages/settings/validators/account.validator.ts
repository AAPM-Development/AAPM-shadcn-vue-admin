import { z } from 'zod'

export const accountValidator = z.object({
  name: z
    .string({
      error: 'Wajib diisi.',
    })
    .min(2, {
      error: 'Nama minimal 2 karakter.',
    })
    .max(30, {
      error: 'Nama maksimal 30 karakter.',
    }),
  dob: z
    .iso
    .datetime()
    .optional()
    .refine(date => date !== undefined, 'Pilih tanggal yang valid.'),
  language: z
    .string()
    .min(1, 'Pilih bahasa.'),
})

export type AccountValidator = z.infer<typeof accountValidator>
