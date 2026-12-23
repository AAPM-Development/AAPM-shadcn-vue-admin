import { z } from 'zod'

import type { env as Env } from '@/validators/env.validator'

import { EnvSchema } from '@/validators/env.validator'

/**
 * Safe values used when the environment is invalid, so the app can still boot
 * and surface `envError` instead of crashing in `constants/app-config.ts`.
 */
const FALLBACK_ENV: Env = {
  VITE_SERVER_API_URL: '',
  VITE_SERVER_API_PREFIX: '/api',
  VITE_SERVER_API_TIMEOUT: 5000,
}

/** `pnpm dev` works in a fresh clone; a production build still has to name its API. */
const DEV_ENV: Partial<Env> = import.meta.env.DEV
  ? { VITE_SERVER_API_URL: 'http://localhost:3000', VITE_SERVER_API_PREFIX: '/api' }
  : {}

const result = EnvSchema.safeParse({ ...DEV_ENV, ...import.meta.env })

export const envError = result.success ? null : result.error

/** The variables that are missing or wrong, by name. */
export const envProblems = envError ? Object.keys(z.flattenError(envError).fieldErrors) : []

if (envError) {
  console.error('❌ Invalid env')
  console.error(z.flattenError(envError))
}

export const env: Env = result.success ? result.data : FALLBACK_ENV
