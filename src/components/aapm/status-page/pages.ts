/**
 * Copy table of the AAPM static pages (D:\SA\ASSET\aapm-static-pages\build.mjs `PAGES`): names, headings
 * and actions verbatim; the explanatory paragraphs are dropped (minimal copy — the heading says it).
 * 401's primary action signs in (the ERP has a sign-in page; the public sites do not).
 */
export type StatusAction
  = | 'home'
    | 'homeGhost'
    | 'back'
    | 'reload'
    | 'retry'
    | 'login'

export interface StatusCopy {
  name: string
  heading: string
  actions: StatusAction[]
}

export const ERROR_PAGES: Record<number, StatusCopy> = {
  400: {
    name: 'Bad Request',
    heading: 'Permintaan tidak valid',
    actions: ['home', 'back'],
  },
  401: {
    name: 'Unauthorized',
    heading: 'Perlu masuk dahulu',
    actions: ['login', 'back'],
  },
  403: {
    name: 'Forbidden',
    heading: 'Akses dibatasi',
    actions: ['home', 'back'],
  },
  404: {
    name: 'Not Found',
    heading: 'Halaman tidak ditemukan',
    actions: ['home', 'back'],
  },
  405: {
    name: 'Method Not Allowed',
    heading: 'Metode tidak diizinkan',
    actions: ['home', 'back'],
  },
  408: {
    name: 'Request Timeout',
    heading: 'Waktu permintaan habis',
    actions: ['reload', 'homeGhost'],
  },
  410: {
    name: 'Gone',
    heading: 'Halaman sudah tidak tersedia',
    actions: ['home', 'back'],
  },
  429: {
    name: 'Too Many Requests',
    heading: 'Terlalu banyak permintaan',
    actions: ['retry', 'homeGhost'],
  },
  500: {
    name: 'Internal Server Error',
    heading: 'Terjadi kendala',
    actions: ['reload', 'homeGhost'],
  },
  502: {
    name: 'Bad Gateway',
    heading: 'Gangguan koneksi server',
    actions: ['reload', 'homeGhost'],
  },
  503: {
    name: 'Service Unavailable',
    heading: 'Layanan sedang sibuk',
    actions: ['retry', 'homeGhost'],
  },
  504: {
    name: 'Gateway Timeout',
    heading: 'Server terlalu lama merespons',
    actions: ['reload', 'homeGhost'],
  },
}

/** maintenance.html — the scheduled 503 (`php artisan down`, legacy app.fullMaintenance). */
export const MAINTENANCE = {
  eyebrow: 'Pemeliharaan terjadwal',
  heading: 'Sedang dirawat',
  actions: ['reload'] as StatusAction[],
}

/** Error pages Laravel can answer itself; 408/502/504 come from the web server (public/errors). */
export function errorCopy(status: number): StatusCopy {
  return ERROR_PAGES[status] ?? ERROR_PAGES[500]
}
