/**
 * Dates as people here write them: 23/12/2026 on screen, 2026-12-23 in the model and in the form that is sent. Text in, text
 * out: no time zone can move a day.
 */

const two = (n: number | string) => String(n).padStart(2, '0')

/** `2026-12-23` → `23/12/2026`. */
export function showDate(iso: string | null | undefined): string {
  const [, y, m, d] = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '') ?? []
  return y ? `${d}/${m}/${y}` : ''
}

/** What someone typed or pasted → `2026-12-23`, or null when it is not a day that exists. Day first: 5/6 is 5 June. */
export function readDate(text: string, today = new Date()): string | null {
  const value = text.trim()
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value)
  const local = /^(\d{1,2})[/.\-\s](\d{1,2})(?:[/.\-\s](\d{4}|\d{2}))?$/.exec(value) ?? /^(\d{2})(\d{2})(\d{4}|\d{2})$/.exec(value)
  const [y, m, d] = iso ? [iso[1]!, iso[2]!, iso[3]!] : local ? [local[3] ?? String(today.getFullYear()), local[2]!, local[1]!] : []
  if (!y || !m || !d)
    return null
  const year = y.length === 2 ? 2000 + Number(y) : Number(y)
  const date = new Date(Date.UTC(year, Number(m) - 1, Number(d)))
  const exists = date.getUTCFullYear() === year && date.getUTCMonth() === Number(m) - 1 && date.getUTCDate() === Number(d)
  return exists ? `${String(year).padStart(4, '0')}-${two(m)}-${two(d)}` : null
}

/** Puts the slashes in while someone types digits at the end of the field; leaves every other edit alone. */
export function typeDate(text: string, atEnd: boolean, erasing: boolean): string {
  if (!atEnd || erasing || /[^\d/]/.test(text))
    return text
  const clean = text.replace(/\/{2,}/g, '/')
  const parts = clean.split('/')
  // "23" and "23/12" are whole parts: what comes next belongs to the next one
  return parts.length < 3 && parts.at(-1)!.length === 2 ? `${clean}/` : clean
}
