<script setup lang="ts">
import { LoaderIcon } from '@lucide/vue'

import type { DataTableLayout, DataTableToolbarFilter } from '@/components/data-table'

import { DataTable, DataTableToolbar } from '@/components/data-table'
import { BasicPage } from '@/components/global-layout'
import { Button } from '@/components/ui/button'

import { columns } from './components/columns'
import UserCreate from './components/user-create.vue'
import UserInvite from './components/user-invite.vue'
import { callTypes, userTypes } from './data/data'
import { users } from './data/users'

const loading = shallowRef(false)

const filters = [
  { column: 'status', title: 'Status', options: callTypes },
  { column: 'role', title: 'Peran', options: userTypes },
] satisfies DataTableToolbarFilter[]

// Phone steps aside first; on a narrow table each user becomes a card: username, status and role, then email and phone.
const layout: DataTableLayout = {
  label: 'Tabel pengguna',
  secondary: ['phoneNumber'],
  card: { username: 'title', status: 'badge', role: 'badge' },
  labels: { email: 'Email', phoneNumber: 'Telepon' },
}

/** The loading demo is a developer tool: it shows the skeleton, so it stays out of production builds. */
const isDev = import.meta.env.DEV

function mockLoading() {
  loading.value = true
  setTimeout(() => {
    loading.value = false
  }, 2000)
}
</script>

<template>
  <BasicPage
    title="Pengguna"
    description="Kelola akun pengguna aplikasi."
  >
    <template #actions>
      <UserInvite />
      <UserCreate />
    </template>
    <DataTable :loading :data="users" :columns="columns" :layout="layout">
      <template #toolbar="{ table }">
        <DataTableToolbar
          title="Daftar pengguna"
          :table="table"
          :filters="filters"
          search-column="username"
          search-placeholder="Cari username"
        >
          <template v-if="isDev" #actions>
            <Button variant="ghost" size="sm" :disabled="loading" :aria-busy="loading" @click="mockLoading">
              <LoaderIcon :data-loading="loading || undefined" />{{ loading ? 'Memuat…' : 'Uji memuat' }}
            </Button>
          </template>
        </DataTableToolbar>
      </template>
    </DataTable>
  </BasicPage>
</template>

<route lang="yaml">
meta:
  title: 'Pengguna'
  icon: 'users'
  permission: 'users.manage'
</route>
