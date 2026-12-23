<script setup lang="ts">
import { Trash2Icon } from '@lucide/vue'

import type { DataTableLayout, DataTableToolbarFilter } from '@/components/data-table'

import { DataTable, DataTableBulkActions, DataTableToolbar } from '@/components/data-table'
import { BasicPage } from '@/components/global-layout'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

import { columns } from './components/columns'
import TaskCreate from './components/task-create.vue'
import TaskDeleteBatch from './components/task-delete-batch.vue'
import TaskImport from './components/task-import.vue'
import { priorities, statuses } from './data/data'
import tasks from './data/tasks.json'

const taskDeleteBatchOpen = shallowRef(false)

const filters = [
  { column: 'status', title: 'Status', options: statuses },
  { column: 'priority', title: 'Prioritas', options: priorities },
] satisfies DataTableToolbarFilter[]

// On a narrow table each task becomes a card: title (with its label), status and priority, then the code.
const layout: DataTableLayout = {
  label: 'Tabel tugas',
  card: { title: 'title', status: 'badge', priority: 'badge', id: 'field' },
  labels: { id: 'Kode' },
}
</script>

<template>
  <BasicPage
    title="Tugas"
    description="Pantau dan kelola tugas tim."
  >
    <template #actions>
      <TaskImport />
      <TaskCreate />
    </template>
    <DataTable :data="tasks" :columns="columns" :layout="layout">
      <template #toolbar="{ table }">
        <DataTableToolbar
          title="Daftar tugas"
          :table="table"
          :filters="filters"
          search-column="title"
          search-placeholder="Cari judul tugas"
        />
      </template>

      <template #bulk-actions="{ table }">
        <DataTableBulkActions entity-name="tugas" :table="table">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger as-child>
                <Button
                  variant="destructive"
                  size="icon"
                  class="size-8"
                  aria-label="Hapus tugas terpilih"
                  title="Hapus tugas terpilih"
                  @click="taskDeleteBatchOpen = true"
                >
                  <Trash2Icon />
                  <span class="sr-only">Hapus tugas terpilih</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Hapus tugas terpilih</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TaskDeleteBatch
            v-model:open="taskDeleteBatchOpen"
            :table="table"
          />
        </DataTableBulkActions>
      </template>
    </DataTable>
  </BasicPage>
</template>

<route lang="yaml">
meta:
  title: 'Tugas'
  icon: 'tasks'
  permission: 'tasks.view'
  bottomNav: true
</route>
