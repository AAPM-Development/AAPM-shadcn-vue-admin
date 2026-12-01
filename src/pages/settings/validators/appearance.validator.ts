import { z } from 'zod'

export const appearanceValidator = z.object({
  theme: z
    .enum(['light', 'dark'], {
      error: 'Pilih tema.',
    }),
  font: z
    .enum(['inter', 'manrope', 'system'], {
      error: 'Pilih font.',
    }),
})

export type AppearanceValidator = z.infer<typeof appearanceValidator>
