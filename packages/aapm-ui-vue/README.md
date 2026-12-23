# @aapm/ui-vue

Komponen Vue 3 dengan gaya AAPM dan perilaku interaktif dari Reka UI. Paket berisi JavaScript ESM, deklarasi TypeScript, dan CSS siap pakai.

## Instalasi

Dari proyek Vue 3.5+, pasang tarball lokal `pnpm add /path/to/aapm-ui-vue-<version>.tgz`. Jika versi sudah diterbitkan, gunakan akun atau kredensial CI yang memiliki akses baca ke paket privat scope `@aapm` di npm:

```sh
pnpm add @aapm/ui-vue
```

Impor CSS sekali di entry point aplikasi atau layout root. CSS menyertakan token, utility komponen, dan reset global Tailwind. Tailwind tidak wajib di konsumen; gunakan CSS aplikasi atau utility dari build Tailwind konsumen untuk gaya tambahan pada prop `class`.

```ts
import '@aapm/ui-vue/styles.css'
```

Untuk font brand Inter dan Outfit, instal `@aapm/theme` dan tambahkan `import '@aapm/theme/fonts'` di entry point. Mode gelap mengikuti kelas `dark` di `<html>`, termasuk konten dialog yang dipindahkan ke `body`.

```vue
<script setup lang="ts">
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@aapm/ui-vue'
</script>

<template>
  <Dialog>
    <DialogTrigger as-child>
      <Button>Buka rincian</Button>
    </DialogTrigger>
    <DialogContent>
      <DialogTitle>Rincian tugas</DialogTitle>
      <DialogDescription>Periksa informasi sebelum melanjutkan.</DialogDescription>
    </DialogContent>
  </Dialog>
</template>
```

## Isi paket

**Aplikasi**

- Kerangka: `AppFrame` dan `NavTree`. Menu bertingkat, rel ikon dengan panel samping, header yang menempel. `focus` menciutkan menu pada halaman tambah atau ubah.
- Daftar: `ListCard`, `StatTile`.
- Formulir: `FormCard`, `FormGrid`, `FormItem`, `FormActions`, `LineItems`, `NumberInput`, `DateInput`, `DateRangeInput`, `SearchSelect`.
- Tunggu dan pesan: `AppToasts`, `notify`, `BusyButton`, `WaitRegion`, `WaitRing`, `beginWait`, `waitFor`.
- Format: `formatRupiah`, `formatQuantity`, `formatNumber`, `formatPercent`, `showDate`, `readDate`.

**Dasar**

Keluarga komponen shadcn-vue bergaya AAPM, antara lain Button, Card, Dialog, Sheet, Popover, DropdownMenu, Select, Table, Tabs, dan Tooltip. Daftar lengkapnya ada di `/ui-kit`.

Paket ini tidak mengenal router, store, atau API. `NavTree` menerima `current` dan memakai `RouterLink` bila aplikasi memasangnya, selain itu tautan biasa. Routing, izin, dan data tetap milik aplikasi. Uang tampil `Rp 1.000.000,00`, tetapi model `NumberInput` tetap angka biasa. Tanggal tampil `23/12/2026`, modelnya `2026-12-23`.

```vue
<script setup lang="ts">
import { AppFrame, AppToasts, NavTree } from '@aapm/ui-vue'

const groups = [{ label: 'Operasional', items: [{ label: 'Pembelian', children: [{ label: 'Daftar', to: '/pembelian' }] }] }]
</script>

<template>
  <AppFrame>
    <template #brand="{ rail }">
      <strong>{{ rail ? 'A' : 'AAPM' }}</strong>
    </template>
    <template #menu="{ rail, panelClass }">
      <NavTree label="Menu utama" :groups="groups" current="/pembelian" :rail="rail" :panel-class="panelClass" />
    </template>
    <slot />
  </AppFrame>
  <AppToasts />
</template>
```

Impor `TooltipProvider` saat memasang Tooltip. Isi judul dan deskripsi dialog agar pengguna mendapat konteks.

Di aplikasi demo, buka `/ui-kit` untuk mencari komponen, menyalin contoh Vue, dan membaca props, slots, events, serta keyboard per bagian. Tautan seperti `/ui-kit#komponen-dialog` membuka dokumentasi komponen langsung. Contoh komposisi aplikasi tersedia di **Galeri ERP**.

Untuk Bootstrap, Blade, CodeIgniter, React, Svelte, atau React Native, gunakan format token, komponen HTML/CSS, atau adapter dari `@aapm/theme` sesuai stack. Buka `/ui-kit#lintas-stack` untuk melihat contoh tanpa Vue.

## Build lokal

Jalankan dari root repositori dengan Node.js 22.15+ dan pnpm 11.28.8.

```sh
pnpm install --frozen-lockfile
pnpm ui:build
pnpm --dir packages/aapm-ui-vue pack
pnpm theme:build
pnpm --dir packages/aapm-theme pack
```

Kode komponen digunakan bersama dengan aplikasi demo. File hasil build ada di `dist/` masing-masing paket.
