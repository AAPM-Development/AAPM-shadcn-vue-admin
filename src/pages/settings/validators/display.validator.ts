import { z } from 'zod'

export const displayValidator = z.object({
  items: z
    .array(z.string())
    .refine(value => value.some(item => item), {
      error: 'Pilih minimal satu item.',
    }),
})

export type DisplayValidator = z.infer<typeof displayValidator>
