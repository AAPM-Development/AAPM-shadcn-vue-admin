<script setup lang="ts">
import type { LineColumn } from '@/components/aapm/kit'

import { notify } from '@/components/aapm/feedback/notify'
import { BusyButton, DateInput, focusFirstError, FormActions, FormCard, FormGrid, FormItem, LineItems, NumberInput, SearchSelect } from '@/components/aapm/kit'
import { useDirtyGuard } from '@/components/aapm/shell/use-unsaved-guard'
import { BasicPage } from '@/components/global-layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { formatRupiah } from '@/lib/format-id'

import { PRODUCTS, SUPPLIERS, UNITS } from './data/feed-invoices'

const VAT = 0.11
const router = useRouter()

interface Line { id: number, product: string | null, quantity: number | null, unit: string, price: number | null }
let lastId = 0
const line = (): Line => reactive({ id: ++lastId, product: null, quantity: null, unit: 'kg', price: null })

const form = reactive({ supplier: null as string | null, number: '', date: null as string | null, due: null as string | null, freight: null as number | null, note: '' })
const lines = shallowReactive<Line[]>([line()])
const columns: LineColumn[] = [
  { key: 'product', label: 'Produk' },
  { key: 'quantity', label: 'Jumlah', kind: 'quantity' },
  { key: 'unit', label: 'Satuan', kind: 'choice' },
  { key: 'price', label: 'Harga satuan', kind: 'amount' },
  { key: 'total', label: 'Subtotal', kind: 'amount' },
]

const cents = (n: number) => Math.round(n * 100) / 100
const lineTotal = (row: Line) => cents((row.quantity ?? 0) * (row.price ?? 0))
const subtotal = computed(() => cents(lines.reduce((sum, row) => sum + lineTotal(row), 0)))
const vat = computed(() => cents(subtotal.value * VAT))
const totals = computed(() => [
  { label: 'Subtotal', value: formatRupiah(subtotal.value) },
  { label: 'PPN 11%', value: formatRupiah(vat.value) },
  { label: 'Ongkos angkut', value: formatRupiah(form.freight ?? 0) },
  { label: 'Total', value: formatRupiah(cents(subtotal.value + vat.value + (form.freight ?? 0))) },
])

/* The messages appear after the first try to save, then follow what is typed. */
const tried = shallowRef(false)
const errors = computed(() => (!tried.value
  ? {}
  : {
      supplier: form.supplier ? undefined : 'Pilih pemasok.',
      number: form.number.trim() ? undefined : 'Isi nomor faktur dari pemasok.',
      date: form.date ? undefined : 'Isi tanggal faktur.',
      due: form.due && form.date && form.due < form.date ? 'Jatuh tempo tidak boleh sebelum tanggal faktur.' : undefined,
    }) as Partial<Record<'supplier' | 'number' | 'date' | 'due', string>>)
const lineErrors = computed(() => Object.fromEntries((tried.value ? lines : []).map(row => [row.id, {
  product: row.product ? undefined : 'Pilih produk.',
  quantity: row.quantity ? undefined : 'Isi jumlah.',
  price: row.price ? undefined : 'Isi harga.',
}])))
const valid = computed(() => ![...Object.values(errors.value), ...Object.values(lineErrors.value).flatMap(row => Object.values(row))].some(Boolean))

const saving = shallowRef(false)
const saved = shallowRef(false)
useDirtyGuard(() => !saved.value && Boolean(form.supplier || form.number || lines.some(row => row.product || row.price)))

const root = useTemplateRef<HTMLFormElement>('root')
async function save() {
  tried.value = true
  await nextTick()
  if (!valid.value) {
    focusFirstError(root.value)
    return
  }
  saving.value = true
  await new Promise(resolve => setTimeout(resolve, 900)) // the request of a real app
  saving.value = false
  saved.value = true
  notify.success('Faktur tersimpan', { description: `${form.number} · ${totals.value.at(-1)!.value}` })
  await router.push('/purchases/feed-invoices')
}
</script>

<template>
  <BasicPage title="Tambah faktur pakan">
    <form ref="root" novalidate class="grid grid-cols-[minmax(0,1fr)] gap-4" @submit.prevent="save">
      <FormCard title="Faktur">
        <FormGrid>
          <FormItem v-slot="field" label="Pemasok" required :error="errors.supplier">
            <SearchSelect v-bind="field" v-model="form.supplier" :options="SUPPLIERS" placeholder="Cari pemasok" />
          </FormItem>
          <FormItem v-slot="field" label="Nomor faktur pemasok" required :error="errors.number">
            <Input v-bind="field" v-model="form.number" autocomplete="off" placeholder="Contoh: INV/2026/12/0481" />
          </FormItem>
          <FormItem v-slot="field" label="Tanggal faktur" span="short" required :error="errors.date">
            <DateInput v-bind="field" v-model="form.date" />
          </FormItem>
          <FormItem v-slot="field" label="Jatuh tempo" span="short" :error="errors.due">
            <DateInput v-bind="field" v-model="form.due" :min="form.date" />
          </FormItem>
          <FormItem v-slot="field" label="Ongkos angkut" span="short">
            <NumberInput v-bind="field" v-model="form.freight" kind="currency" />
          </FormItem>
          <FormItem v-slot="field" label="Catatan" span="full">
            <Textarea v-bind="field" v-model="form.note" rows="2" />
          </FormItem>
        </FormGrid>
      </FormCard>

      <FormCard title="Rincian">
        <LineItems label="Rincian faktur" :columns="columns" :rows="lines" :row-key="row => row.id" :errors="lineErrors" :totals="totals" @add="lines.push(line())" @remove="(_, index) => lines.splice(index, 1)">
          <template #cell-product="{ row, field }">
            <SearchSelect v-bind="field" v-model="row.product" :options="PRODUCTS" placeholder="Cari produk" />
          </template>
          <template #cell-quantity="{ row, field }">
            <NumberInput v-bind="field" v-model="row.quantity" kind="quantity" :digits="3" />
          </template>
          <template #cell-unit="{ row, field }">
            <NativeSelect v-bind="field" v-model="row.unit">
              <NativeSelectOption v-for="unit in UNITS" :key="unit" :value="unit">
                {{ unit }}
              </NativeSelectOption>
            </NativeSelect>
          </template>
          <template #cell-price="{ row, field }">
            <NumberInput v-bind="field" v-model="row.price" kind="currency" prefix="" />
          </template>
          <template #cell-total="{ row }">
            <p class="flex min-h-9 items-center justify-end pe-[calc(--spacing(3)+1px)] whitespace-nowrap numeric">
              {{ formatRupiah(lineTotal(row)) }}
            </p>
          </template>
        </LineItems>
        <FormActions>
          <Button type="button" variant="outline" as-child>
            <RouterLink to="/purchases/feed-invoices">
              Batal
            </RouterLink>
          </Button>
          <BusyButton type="submit" :busy="saving">
            Simpan
          </BusyButton>
        </FormActions>
      </FormCard>
    </form>
  </BasicPage>
</template>

<route lang="yaml">
meta:
  title: 'Tambah faktur pakan'
  permission: 'purchases.create'
  parent: '/purchases/feed-invoices'
  focus: true
</route>
