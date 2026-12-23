import type { SearchOption } from '@/components/aapm/kit'
import type { FacetedFilterOption } from '@/components/data-table'

export type InvoiceStatus = 'draft' | 'open' | 'paid' | 'overdue'

export interface FeedInvoice {
  id: string
  number: string
  supplier: string
  date: string
  due: string
  amount: number
  paid: number
  status: InvoiceStatus
}

export const STATUSES: (FacetedFilterOption<InvoiceStatus> & { tone: 'neutral' | 'amber' | 'green' | 'red' })[] = [
  { value: 'draft', label: 'Draf', tone: 'neutral' },
  { value: 'open', label: 'Belum lunas', tone: 'amber' },
  { value: 'paid', label: 'Lunas', tone: 'green' },
  { value: 'overdue', label: 'Lewat tempo', tone: 'red' },
]

export const SUPPLIERS: SearchOption[] = [
  { value: 'nusantara', label: 'PT Pakan Nusantara', note: 'Padang' },
  { value: 'jagung', label: 'CV Jagung Limapuluh Kota', note: 'Payakumbuh' },
  { value: 'protein', label: 'PT Sumber Protein Asia', note: 'Medan' },
  { value: 'bekatul', label: 'UD Bekatul Payakumbuh', note: 'Payakumbuh' },
]
export const PRODUCTS: SearchOption[] = [
  { value: 'layer-18', label: 'Pakan layer 18% (50 kg)', note: 'Stok 12.400 kg' },
  { value: 'jagung', label: 'Jagung giling', note: 'Stok 38.250 kg' },
  { value: 'bekatul', label: 'Bekatul halus', note: 'Stok 9.100 kg' },
  { value: 'ikan', label: 'Tepung ikan 60%', note: 'Stok 2.750 kg' },
  { value: 'konsentrat', label: 'Konsentrat layer 36%', note: 'Stok 6.000 kg' },
  { value: 'premix', label: 'Premix vitamin', note: 'Stok 480 kg' },
]
export const UNITS = ['kg', 'zak', 'ton']

/** Sample figures: from nothing to the billions, whole and with cents. */
const ROWS: [supplier: number, date: string, due: string, amount: number, paid: number, status: InvoiceStatus][] = [
  [0, '2026-12-21', '2027-01-20', 184_500_000, 0, 'open'],
  [1, '2026-12-19', '2027-01-02', 1_250_000_000, 625_000_000, 'open'],
  [2, '2026-12-18', '2027-01-17', 96_412_350.5, 0, 'draft'],
  [3, '2026-12-15', '2026-12-22', 12_750_000, 0, 'overdue'],
  [0, '2026-12-12', '2027-01-11', 9_999_999_999.99, 9_999_999_999.99, 'paid'],
  [1, '2026-12-10', '2026-12-24', 43_200_000, 43_200_000, 'paid'],
  [2, '2026-12-08', '2027-01-07', 271_800_000, 100_000_000, 'open'],
  [0, '2026-12-04', '2027-01-03', 188_100_000, 188_100_000, 'paid'],
  [3, '2026-12-01', '2026-12-08', 8_640_000, 0, 'overdue'],
  [1, '2026-11-27', '2026-12-11', 57_375_000, 57_375_000, 'paid'],
  [2, '2026-11-24', '2026-12-24', 302_050_000, 302_050_000, 'paid'],
  [0, '2026-11-20', '2026-12-20', 179_900_000, 179_900_000, 'paid'],
]

export const feedInvoices: FeedInvoice[] = ROWS.map(([supplier, date, due, amount, paid, status], i) => ({
  id: String(i + 1),
  number: `FP-${date.slice(2, 4)}${date.slice(5, 7)}-${String(48 - i).padStart(4, '0')}`,
  supplier: SUPPLIERS[supplier]!.label,
  date,
  due,
  amount,
  paid,
  status,
}))
