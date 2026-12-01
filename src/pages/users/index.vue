<script setup lang="ts">
import { LoaderIcon } from '@lucide/vue'

import type { DataTableToolbarFilter } from '@/components/data-table'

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
    sticky
  >
    <template #actions>
      <UserInvite />
      <UserCreate />
      <Button variant="outline" :disabled="loading" :aria-busy="loading" @click="mockLoading">
        <LoaderIcon :data-loading="loading || undefined" />{{ loading ? 'Memuat…' : 'Simulasi memuat' }}
      </Button>
    </template>
    <DataTable :loading :data="users" :columns="columns">
      <template #toolbar="{ table }">
        <DataTableToolbar
          :table="table"
          :filters="filters"
          search-column="username"
          search-placeholder="Filter pengguna berdasarkan username..."
        />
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
