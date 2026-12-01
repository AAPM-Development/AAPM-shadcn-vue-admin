import { z } from 'zod'

import { userRoleSchema, userStatusSchema } from '../data/schema'

const required = 'Wajib diisi.'

export const userValidator = z.object({
  id: z.string().optional(),
  firstName: z.string().min(1, required),
  lastName: z.string().min(1, required),
  username: z.string().min(1, required),
  // Required first, then the format: a blank field shows one message, not two
  email: z.string().min(1, required).pipe(z.email({ error: 'Alamat email tidak valid.' })),
  phoneNumber: z.string().min(1, required),
  status: userStatusSchema,
  role: userRoleSchema,
})

export type UserValidator = z.infer<typeof userValidator>
