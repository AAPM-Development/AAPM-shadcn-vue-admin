/** Product name shown in the browser tab, history and bookmarks. */
export const APP_TITLE = 'AAPM Cloud ERP'

/** "Ringkasan produksi · AAPM Cloud ERP": the page first, so a row of tabs stays readable. */
export function pageTitle(title?: unknown): string {
  return typeof title === 'string' && title.trim() ? `${title.trim()} · ${APP_TITLE}` : APP_TITLE
}
