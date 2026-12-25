<script setup lang="ts">
import type { ActiveContext, ContextScope, PageAction } from '@/design-system/contracts'
import type { DemoRole } from '@/stores/access'

import { notify } from '@/components/aapm/feedback/notify'
import SegmentedControl from '@/components/aapm/segmented-control.vue'
import AppBreadcrumbs from '@/components/aapm/shell/AppBreadcrumbs.vue'
import AuthShell from '@/components/aapm/shell/AuthShell.vue'
import BottomNav from '@/components/aapm/shell/BottomNav.vue'
import ContextBanner from '@/components/aapm/shell/ContextBanner.vue'
import ContextSwitcher from '@/components/aapm/shell/ContextSwitcher.vue'
import DensityControl from '@/components/aapm/shell/DensityControl.vue'
import NotificationPanel from '@/components/aapm/shell/NotificationPanel.vue'
import PageHeader from '@/components/aapm/shell/PageHeader.vue'
import ProfileMenu from '@/components/aapm/shell/ProfileMenu.vue'
import RouteTabs from '@/components/aapm/shell/RouteTabs.vue'
import SafeBack from '@/components/aapm/shell/SafeBack.vue'
import ScopePicker from '@/components/aapm/shell/ScopePicker.vue'
import SectionNav from '@/components/aapm/shell/SectionNav.vue'
import ShellSidebar from '@/components/aapm/shell/ShellSidebar.vue'
import { Button } from '@/components/ui/button'
import { Sidebar, SidebarContent, SidebarProvider } from '@/components/ui/sidebar'
import { buildBottomNav, buildNav } from '@/lib/navigation'
import { NAV_OUTLINE } from '@/router/nav-outline'
import { routeFacts } from '@/router/route-facts'
import { ROLE_KEYS, ROLE_LABEL } from '@/stores/access'
import { DEMO_COMPANIES } from '@/stores/context'
import { useNotificationStore } from '@/stores/notifications'

import KitSection from './kit-section.vue'

/**
 * B2a demos. The frame around this page IS the AppShell; these sections show each piece on its
 * own with demo data, and a role switch to watch permission filtering re-shape the menu.
 */
const router = useRouter()
const facts = routeFacts(router.getRoutes())

const role = shallowRef<DemoRole>('manajer')
const roles = (Object.keys(ROLE_LABEL) as DemoRole[]).map(value => ({ value, label: ROLE_LABEL[value] }))
const permissions = computed(() => ({ status: 'ready' as const, keys: new Set(ROLE_KEYS[role.value]) }))
const nav = computed(() => buildNav(NAV_OUTLINE, facts, permissions.value))
const bottom = computed(() => buildBottomNav(NAV_OUTLINE, facts, permissions.value))
const demoPath = shallowRef('/tasks')

const scope = shallowRef<ContextScope>({ companies: DEMO_COMPANIES, active: { companyId: 'aapm', siteId: 'farm-payakumbuh' } })
function switchContext(next: ActiveContext) {
  scope.value = { ...scope.value, active: next }
  notify.success('Konteks diganti (demo)')
}
const single: ContextScope = { companies: [{ id: 'academy', name: 'AAPM Academy', sites: [{ id: 'pelatihan', name: 'Pelatihan' }] }], active: { companyId: 'academy', siteId: 'pelatihan' } }
const bannerShown = shallowRef(true)

const crumbs = [
  { label: 'Gudang pakan', to: '/dashboard' },
  { label: 'Penerimaan barang', to: '/tasks' },
  { label: 'GRN-DEMO-002', to: '/tasks' },
  { label: 'Koreksi baris 2' },
]

const actions: PageAction[] = [
  { label: 'Buat penerimaan', intent: 'create', icon: 'add', primary: true },
  { label: 'Ekspor', intent: 'export', icon: 'export' },
  { label: 'Cetak rekap', intent: 'print', icon: 'print', availability: { state: 'disabled', reason: 'Belum ada penerimaan pada periode ini' } },
]
const sections = [
  { id: 'demo-ringkasan', label: 'Ringkasan' },
  { id: 'demo-baris', label: 'Baris barang' },
  { id: 'demo-lampiran', label: 'Lampiran' },
  { id: 'demo-riwayat', label: 'Riwayat' },
]

const scopeIds = shallowRef<string[]>(['farm-payakumbuh', 'gudang-pakan'])
const inbox = useNotificationStore()
</script>

<template>
  <div class="grid min-w-0 gap-4">
    <KitSection id="shell" eyebrow="AppShell" title="Shell aplikasi" description="Bingkai halaman ini adalah AppShell: menu berbasis izin, konteks perusahaan → lokasi, remah roti, notifikasi, profil, dan navigasi bawah di ponsel. Semuanya dibangun dari meta rute + outline menu + izin, jadi menu, remah roti, dan penjaga rute tidak bisa berbeda.">
      <ul class="grid gap-2 text-sm sm:grid-cols-2">
        <li class="rounded-xl border p-3">
          <span class="font-medium">Lewati ke konten</span>: tekan Tab sekali di halaman mana pun.
        </li>
        <li class="rounded-xl border p-3">
          <span class="font-medium">Landmark berlabel</span>: Menu utama, Remah roti, Navigasi bawah, Bagian halaman.
        </li>
        <li class="rounded-xl border p-3">
          <span class="font-medium">URL terlarang</span>: dibuka langsung, diarahkan ke 403 dengan alamat asal.
        </li>
        <li class="rounded-xl border p-3">
          <span class="font-medium">Perubahan belum disimpan</span>: Kembali dan ganti konteks bertanya dulu.
        </li>
      </ul>
    </KitSection>

    <KitSection id="navigasi-izin" eyebrow="ShellSidebar" title="Menu berbasis izin" description="Item yang tidak boleh dibuka disembunyikan; grup kosong ikut hilang. Ganti peran untuk melihat menu menyusun ulang dirinya.">
      <div class="grid min-w-0 gap-4">
        <SegmentedControl v-model="role" :options="roles" label="Peran demo" />
        <p class="text-sm text-muted-foreground">
          Menu untuk <span class="font-medium text-foreground">{{ ROLE_LABEL[role] }}</span> · {{ nav.length }} grup
        </p>
        <div class="max-w-xs overflow-hidden rounded-2xl border bg-sidebar">
          <SidebarProvider class="min-h-0">
            <Sidebar collapsible="none" class="w-full bg-transparent">
              <SidebarContent>
                <ShellSidebar :nav="nav" :path="demoPath" :permissions="permissions" />
              </SidebarContent>
            </Sidebar>
          </SidebarProvider>
        </div>
      </div>
    </KitSection>

    <KitSection id="konteks" eyebrow="ContextSwitcher · ContextBanner" title="Perusahaan → lokasi" description="Pasangan aktif selalu terlihat. Satu perusahaan dengan satu lokasi menjadi label biasa. Pergantian di tab lain tidak mengubah tab ini diam-diam, muncul pemberitahuan.">
      <div class="grid min-w-0 gap-4">
        <div class="flex min-w-0 flex-wrap items-center gap-4">
          <ContextSwitcher :scope="scope" @change="switchContext" />
          <ContextSwitcher :scope="single" />
        </div>
        <div class="overflow-hidden rounded-xl border">
          <ContextBanner :show="bannerShown" @reload="bannerShown = false" />
          <div class="flex min-w-0 flex-wrap items-center justify-between gap-2 p-3 text-sm text-muted-foreground">
            Isi tab
            <Button v-if="!bannerShown" size="sm" variant="outline" @click="bannerShown = true">
              Tampilkan lagi
            </Button>
          </div>
        </div>
      </div>
    </KitSection>

    <KitSection id="remah-roti" eyebrow="AppBreadcrumbs · SafeBack" title="Remah roti dan kembali yang aman" description="Dibangun dari induk tiap halaman. Lebih dari tiga tingkat, bagian tengah dilipat. Kembali menuju induk, bukan riwayat peramban.">
      <div class="grid min-w-0 gap-3">
        <AppBreadcrumbs :crumbs="crumbs" />
        <AppBreadcrumbs :crumbs="crumbs.slice(-2)" />
        <SafeBack :crumbs="crumbs" class="justify-self-start" />
      </div>
    </KitSection>

    <KitSection id="header-halaman" eyebrow="PageHeader" title="Header halaman" description="Satu aksi utama selalu terlihat; aksi lain di sampingnya mulai lebar sm, dan masuk ke “Aksi lain” di ponsel. Aksi yang terblokir menjelaskan alasannya.">
      <PageHeader
        eyebrow="Gudang pakan"
        title="Penerimaan barang"
        description="Penerimaan standard dari pemasok, siap diposting ke jurnal stok."
        state="work.pending_review"
        :actions="actions"
        @action="notify.success(`Aksi: ${$event}`)"
      />
    </KitSection>

    <KitSection id="bagian-halaman" eyebrow="SectionNav" title="Bagian halaman" description="Untuk form panjang dan halaman detail: rel di samping pada layar lebar, deretan chip yang bergulir sendiri di ponsel.">
      <div class="grid min-w-0 gap-4 lg:grid-cols-[12rem_minmax(0,1fr)]">
        <div class="min-w-0 lg:sticky lg:top-32 lg:self-start">
          <SectionNav :items="sections" />
        </div>
        <div class="grid min-w-0 gap-3">
          <div v-for="s in sections" :id="s.id" :key="s.id" class="grid min-h-32 place-items-center rounded-xl border border-dashed text-sm text-muted-foreground">
            {{ s.label }}
          </div>
        </div>
      </div>
    </KitSection>

    <KitSection id="tab-rute" eyebrow="RouteTabs" title="Tab yang tersimpan di alamat" description="Tab terbuka ada di ?contoh=. Tombol kembali berpindah tab, tautan yang dibagikan membuka tab yang tepat.">
      <RouteTabs param="contoh" label="Tab detail dokumen" :items="[{ value: 'ringkasan', label: 'Ringkasan' }, { value: 'baris', label: 'Baris', badge: '4' }, { value: 'riwayat', label: 'Riwayat' }]">
        <template #ringkasan>
          <p class="text-sm text-muted-foreground">
            Ringkasan dokumen GRN-DEMO-002.
          </p>
        </template>
        <template #baris>
          <p class="text-sm text-muted-foreground">
            Empat baris barang.
          </p>
        </template>
        <template #riwayat>
          <p class="text-sm text-muted-foreground">
            Riwayat persetujuan dan koreksi.
          </p>
        </template>
      </RouteTabs>
    </KitSection>

    <KitSection id="navigasi-bawah" eyebrow="BottomNav" title="Navigasi bawah" description="Untuk staf lapangan di ponsel: tujuan milik peran itu saja, di atas area aman, menyingkir saat keyboard terbuka. Di aplikasi hanya tampil di bawah md; di sini diperlihatkan di tempat.">
      <div class="mx-auto w-full max-w-sm rounded-island bg-muted/50 p-3 ring-1 ring-border/60">
        <div class="grid min-h-40 place-items-center rounded-island-core bg-background text-sm text-muted-foreground">
          Layar ponsel · {{ ROLE_LABEL[role] }}
        </div>
        <div class="pt-3">
          <BottomNav :items="bottom.items" :overflow="bottom.overflow" :path="demoPath" :floating="false" />
        </div>
      </div>
    </KitSection>

    <KitSection id="lingkup" eyebrow="ScopePicker" title="Lingkup lokasi" description="Pilih beberapa lokasi lintas perusahaan untuk filter dan laporan. Perusahaan tercentang bila semua lokasinya terpilih, setengah bila sebagian.">
      <div class="grid min-w-0 gap-2">
        <ScopePicker v-model="scopeIds" :companies="DEMO_COMPANIES" class="justify-self-start" />
        <p class="text-xs wrap-anywhere text-muted-foreground">
          Nilai: {{ scopeIds.join(', ') || '-' }}
        </p>
      </div>
    </KitSection>

    <KitSection id="menu-header" eyebrow="ProfileMenu · NotificationPanel" title="Profil dan notifikasi" description="Profil menunjukkan siapa yang masuk dan perannya. Notifikasi menghitung yang belum dibaca; aturan pengiriman milik inbox (B4).">
      <div class="flex min-w-0 flex-wrap items-center gap-4">
        <ProfileMenu :user="{ name: 'Pengguna Demo', email: 'pengguna.demo@contoh.test', role: ROLE_LABEL[role] }" class="max-w-64" @intent="notify.success(`Profil: ${$event}`)" />
        <NotificationPanel :items="inbox.items" @open="inbox.markRead($event.id)" @mark-all-read="inbox.markAllRead()" />
        <NotificationPanel :items="[]" />
      </div>
    </KitSection>

    <KitSection id="autentikasi" eyebrow="AuthShell" title="Shell autentikasi" description="Satu kartu di atas pita brand, sama dengan ERP, AAPM App, dan app.aapm.co.id. Langkah berganti di dalam kartu; pita tidak dimulai ulang. busy menampilkan proses tunggu pada pita, tone memberi warna satu aplikasi, dan variant=&quot;panel&quot; memakai panel hijau dua kolom.">
      <AuthShell embedded>
        <div class="grid gap-2 text-sm">
          <p class="text-lg font-semibold">
            Masuk
          </p>
          <p class="text-muted-foreground">
            Form masuk diletakkan di slot ini.
          </p>
          <Button as-child variant="outline" class="justify-self-start">
            <RouterLink to="/auth/sign-in-2">
              Buka halaman masuk
            </RouterLink>
          </Button>
        </div>
      </AuthShell>
    </KitSection>

    <KitSection id="kepadatan" eyebrow="DensityControl" title="Kepadatan tampilan" description="Otomatis merapat di layar pendek; Nyaman, Ringkas, dan Padat berlaku untuk seluruh aplikasi. Target sentuh tidak pernah di bawah 24 px.">
      <DensityControl />
    </KitSection>
  </div>
</template>
