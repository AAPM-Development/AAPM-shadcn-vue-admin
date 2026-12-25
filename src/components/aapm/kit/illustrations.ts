// Explicit imports keep the pictures inside the Vue bundle, even under a nested base URL.
import administrasi from './illustrations/administrasi.svg?inline'
import aman from './illustrations/aman.svg?inline'
import farmMonitoring from './illustrations/farm-monitoring.svg?inline'
import gudang from './illustrations/gudang.svg?inline'
import keuangan from './illustrations/keuangan.svg?inline'
import kosong from './illustrations/kosong.svg?inline'
import laporan from './illustrations/laporan.svg?inline'
import pakan from './illustrations/pakan.svg?inline'
import pembelian from './illustrations/pembelian.svg?inline'
import penjualan from './illustrations/penjualan.svg?inline'
import pilih from './illustrations/pilih.svg?inline'
import produksi from './illustrations/produksi.svg?inline'
import sdm from './illustrations/sdm.svg?inline'

export const illustrations = {
  administrasi,
  aman,
  'farm-monitoring': farmMonitoring,
  gudang,
  keuangan,
  kosong,
  laporan,
  pakan,
  pembelian,
  penjualan,
  pilih,
  produksi,
  sdm,
}

export type ErpArtwork = keyof typeof illustrations

export const areaTones = {
  'administrasi': 'blue',
  'farm-monitoring': 'lime',
  'gudang': 'blue',
  'keuangan': 'teal',
  'laporan': 'green',
  'pakan': 'amber',
  'pembelian': 'violet',
  'penjualan': 'orange',
  'produksi': 'green',
  'sdm': 'pink',
} as const satisfies Partial<Record<ErpArtwork, string>>

export type ErpArea = keyof typeof areaTones
