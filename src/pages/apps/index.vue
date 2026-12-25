<script setup lang="ts">
import type { TSort } from '@/components/sort-select'

import { BasicPage } from '@/components/global-layout'
import { SortSelect } from '@/components/sort-select'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

import AppCard from './components/app-card.vue'
import apps from './data/apps'

type AppType = 'all' | 'connected' | 'notConnected'

const searchTerm = shallowRef('')
const appType = shallowRef<AppType>('all')
const APP_TYPES: Record<AppType, string> = {
  all: 'Semua',
  connected: 'Terhubung',
  notConnected: 'Belum terhubung',
}

const sort = shallowRef<TSort>('asc')

const appList = computed(() => {
  const normalizedSearchTerm = searchTerm.value.trim().toLowerCase()

  return apps
    .filter((app) => {
      return !normalizedSearchTerm || app.name.toLowerCase().includes(normalizedSearchTerm)
    })
    .filter((app) => {
      if (appType.value === 'all')
        return true
      return appType.value === 'connected' ? app.connected : !app.connected
    })
    .sort((a, b) => {
      if (sort.value === 'asc')
        return a.name.localeCompare(b.name)
      return b.name.localeCompare(a.name)
    })
})
</script>

<template>
  <BasicPage
    title="Aplikasi"
    description="Hubungkan layanan lain ke ruang kerja Anda."
    sticky
  >
    <div class="flex items-end justify-between sm:items-center">
      <div class="flex flex-col gap-4 sm:flex-row">
        <Input
          v-model:model-value="searchTerm"
          aria-label="Cari aplikasi" placeholder="Cari aplikasi…"
          class="h-9 w-40 lg:w-[250px]"
        />

        <Select v-model:model-value="appType">
          <SelectTrigger class="w-44" aria-label="Status aplikasi">
            <SelectValue>{{ APP_TYPES[appType] }}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="(name, type) in APP_TYPES" :key="type" :value="type">
              {{ name }}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <SortSelect v-model:sort="sort" />
    </div>
    <div class="grid grid-cols-1 gap-4 mt-2 lg:grid-cols-3">
      <AppCard
        v-for="app in appList" :key="app.name"
        :app="app"
      />
    </div>
  </BasicPage>
</template>

<route lang="yaml">
meta:
  title: 'Aplikasi'
  icon: 'apps'
  permission: 'apps.view'
  auth: true
</route>
