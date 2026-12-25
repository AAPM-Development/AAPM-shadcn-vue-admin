<script setup lang="ts">
import { BasicPage } from '@/components/global-layout'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

interface ISocialMediaAccount {
  title: string
  desc: string
  url: string
}

const socialMediaAccounts = ref<ISocialMediaAccount[]>([
  { title: 'Dokumentasi komponen', desc: 'Komponen, token warna, dan pola interaksi yang dipakai di aplikasi ini.', url: '/ui-kit' },
])
</script>

<template>
  <BasicPage
    title="Pusat bantuan"
    description="Temukan jawaban atas pertanyaan Anda."
  >
    <Alert>
      <AlertTitle>Perhatian</AlertTitle>
      <AlertDescription>
        Jika belum menemukan jawaban di sini, hubungi administrator aplikasi.
      </AlertDescription>
    </Alert>

    <ul class="grid grid-cols-1 gap-4 mt-4 sm:grid-cols-2 lg:grid-cols-3">
      <li v-for="account in socialMediaAccounts" :key="account.title">
        <a :href="account.url || '#'" target="_blank" rel="noopener noreferrer" class="block p-4 border rounded-lg shadow-sm bg-background border-border">
          <h2 class="mb-2 text-lg font-bold">
            {{ account.title }}
          </h2>
          <p class="text-sm text-muted-foreground">
            {{ account.desc }}
          </p>
        </a>
      </li>
    </ul>
  </BasicPage>
</template>

<route lang="yaml">
meta:
  title: 'Pusat bantuan'
  icon: 'help'
  bottomNav: true
</route>
