import type { StatusCopy } from '@/components/aapm/status-page/pages'

import { ERROR_PAGES } from '@/components/aapm/status-page/pages'

/** Codes with their own copy; the table is shared with ERP V2 (components/aapm/status-page/pages.ts). */
export const ERROR_CODES = Object.keys(ERROR_PAGES).map(Number)

export interface ErrorPage {
  code: number
  copy: StatusCopy
}

const FALLBACK_ERROR_CODE = 404

export function resolveErrorPage(code: string): ErrorPage {
  const n = /^\d{3}$/.test(code) ? Number(code) : Number.NaN
  const resolved = ERROR_PAGES[n] ? n : FALLBACK_ERROR_CODE
  return { code: resolved, copy: ERROR_PAGES[resolved] }
}
