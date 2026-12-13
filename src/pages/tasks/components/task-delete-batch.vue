<script setup lang="ts">
import { toast } from 'vue-sonner'

import type { DataTableInstance } from '@/components/data-table'

import ConfirmDialog from '@/components/confirm-dialog.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import type { Task } from '../data/schema'

const { table } = defineProps<{
  table: DataTableInstance<Task>
}>()

const openModel = defineModel<boolean>('open', {
  default: false,
})

const CONFIRM_WORD = 'HAPUS'

const confirmValue = shallowRef('')

const selectedRows = computed(() => table.getSelectedRowModel().rows)
const selectedCount = computed(() => selectedRows.value.length || 0)
function handleConfirm() {
  if (confirmValue.value !== CONFIRM_WORD) {
    toast.error(`Please type "${CONFIRM_WORD}" to confirm deletion.`)
    return
  }

  const deletedCount = selectedCount.value
  openModel.value = false

  toast.promise(new Promise(resolve => setTimeout(resolve, 2000)), {
    loading: 'Menghapus tugas…',
    success: () => {
      table.resetRowSelection()
      return `${deletedCount} tugas dihapus.`
    },
    error: 'Tugas gagal dihapus.',
  })
}
</script>

<template>
  <ConfirmDialog
    v-model:open="openModel"
    confirm-button-text="Delete"
    destructive
    :disabled="confirmValue.trim() !== CONFIRM_WORD"
    @confirm="handleConfirm"
  >
    <template #title>
      Hapus {{ selectedCount }} tugas?
    </template>
    <template #description>
      Tugas yang dipilih akan dihapus. <br>
      Tindakan ini tidak bisa dibatalkan.
    </template>

    <template #default>
      <Label class="my-4 flex flex-col items-start gap-1.5">
        <span>Ketik {{ CONFIRM_WORD }} untuk konfirmasi:</span>
        <Input
          v-model="confirmValue"
          :placeholder="`Ketik &quot;${CONFIRM_WORD}&quot; untuk konfirmasi.`"
        />
      </Label>

      <Alert variant="destructive">
        <AlertTitle>Peringatan!</AlertTitle>
        <AlertDescription>
          Periksa lagi sebelum menghapus. Data yang dihapus tidak bisa dikembalikan.
        </AlertDescription>
      </Alert>
    </template>
  </ConfirmDialog>
</template>
