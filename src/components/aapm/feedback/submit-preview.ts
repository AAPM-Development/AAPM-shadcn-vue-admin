import { toast } from 'vue-sonner'

import SubmitPreview from './SubmitPreview.vue'

export interface SubmitRow {
  label: string
  value: string
}

/** One submitted value as text. Empty values read as a dash; booleans as Ya/Tidak; dates in Indonesian. */
function formatValue(raw: unknown): string {
  if (raw === undefined || raw === null || raw === '')
    return '-'
  if (typeof raw === 'boolean')
    return raw ? 'Ya' : 'Tidak'
  if (raw instanceof Date)
    return raw.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
  if (Array.isArray(raw)) {
    const items = raw.map(item => (item && typeof item === 'object' && 'value' in item ? String(item.value) : String(item)))
    return items.join(', ') || '-'
  }
  return String(raw)
}

/** Submitted values as rows, in the order of `labels`. Keys without a label stay out of the preview. */
export function rowsOf(values: Record<string, unknown>, labels: Record<string, string>): SubmitRow[] {
  return Object.entries(labels).map(([key, label]) => ({ label, value: formatValue(values[key]) }))
}

/** The label of a stored value (for example "active" becomes "Aktif"). Unknown values pass through. */
export function labelOf<T extends { value: string, label: string }>(options: readonly T[], value: string): string {
  return options.find(option => option.value === value)?.label ?? value
}

/** Submit preview: the egg bumper as the signature, with the submitted rows in a card. */
export function notifySubmitted(rows: SubmitRow[], id?: string | number) {
  return toast.custom(SubmitPreview, {
    unstyled: true,
    duration: 6000,
    componentProps: { rows, id: id === undefined ? undefined : String(id) },
  })
}
