import { defineStore } from 'pinia'

import type { ActiveContext, Company, ContextScope } from '@/design-system/contracts'

/**
 * Active company → site (B2a, UI-FND-004). Persisted in localStorage so a reload or a new tab
 * opens where the user left off; every switch is broadcast so other tabs can warn that their data
 * now belongs to another context instead of switching silently. In the product the companies and
 * sites come from the server for the signed-in user.
 */
export const DEMO_COMPANIES: Company[] = [
  { id: 'aapm', name: 'PT Agung Abadi Putra Mandiri', sites: [
    { id: 'farm-payakumbuh', name: 'Farm Payakumbuh', detail: 'Layer · kandang produksi' },
    { id: 'gudang-pakan', name: 'Gudang pakan', detail: 'Penerimaan & stok bahan' },
    { id: 'kantor-pusat', name: 'Kantor pusat', detail: 'Administrasi' },
  ] },
  { id: 'aapm-pakan', name: 'PT AAPM, Unit Pakan', sites: [
    { id: 'pabrik-pakan', name: 'Pabrik pakan', detail: 'Mixing & gudang pakan' },
  ] },
  { id: 'aapm-academy', name: 'AAPM Academy', sites: [
    { id: 'pelatihan', name: 'Pelatihan', detail: 'Program dan peserta' },
  ] },
]

const KEY = 'aapm.context'
const CHANNEL = 'aapm:context'

/** A saved pair that still exists, else the company's first site, else the first company's first site. */
export function resolveActive(companies: Company[], saved: Partial<ActiveContext> | null): ActiveContext {
  const company = companies.find(c => c.id === saved?.companyId) ?? companies[0]
  if (!company)
    return { companyId: '', siteId: '' }
  const site = company.sites.find(s => s.id === saved?.siteId) ?? company.sites[0]
  return { companyId: company.id, siteId: site?.id ?? '' }
}

function readSaved(): Partial<ActiveContext> | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : null
  }
  catch {
    return null
  }
}

function persist(active: ActiveContext) {
  try {
    localStorage.setItem(KEY, JSON.stringify(active))
  }
  catch {}
}

export const useContextStore = defineStore('aapm-context', () => {
  const companies = shallowRef<Company[]>(DEMO_COMPANIES)
  const active = shallowRef<ActiveContext>(resolveActive(companies.value, readSaved()))
  const changedElsewhere = shallowRef(false)
  persist(active.value)

  const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(CHANNEL)
  if (channel) {
    channel.onmessage = (event: MessageEvent<ActiveContext>) => {
      const other = event.data
      if (other && (other.companyId !== active.value.companyId || other.siteId !== active.value.siteId))
        changedElsewhere.value = true
    }
  }

  const scope = computed<ContextScope>(() => ({ companies: companies.value, active: active.value }))

  /** Switch this tab; unknown pairs are ignored. */
  function setActive(next: ActiveContext) {
    const company = companies.value.find(c => c.id === next.companyId)
    if (!company?.sites.some(s => s.id === next.siteId))
      return
    active.value = { companyId: next.companyId, siteId: next.siteId }
    changedElsewhere.value = false
    persist(active.value)
    channel?.postMessage(active.value)
  }

  return { companies, active, changedElsewhere, scope, setActive }
})
