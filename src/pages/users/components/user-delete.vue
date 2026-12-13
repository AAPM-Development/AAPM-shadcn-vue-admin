<script setup lang="ts">
import { toast } from 'vue-sonner'

import { ModalClose, ModalDescription, ModalFooter, ModalHeader, ModalTitle } from '@/components/prop-ui/modal'
import { Button } from '@/components/ui/button'

import type { User } from '../data/schema'

const { user } = defineProps<{
  user: User
}>()

const emits = defineEmits<{
  remove: []
}>()

function handleRemove() {
  toast(`The following task has been deleted:`, {
    description: h('pre', { class: 'mt-2 w-[340px] rounded-md bg-slate-950 p-4' }, h('code', { class: 'text-white' }, JSON.stringify(user, null, 2))),
  })

  emits('remove')
}
</script>

<template>
  <div>
    <ModalHeader>
      <ModalTitle>
        Hapus pengguna {{ user.username }}?
      </ModalTitle>

      <ModalDescription>
        Pengguna {{ user.username }} akan dihapus. Tindakan ini tidak bisa dibatalkan.
      </ModalDescription>
    </ModalHeader>

    <ModalFooter>
      <ModalClose as-child>
        <Button variant="outline">
          Batal
        </Button>
      </ModalClose>

      <ModalClose as-child>
        <Button variant="destructive" @click="handleRemove">
          Hapus
        </Button>
      </ModalClose>
    </ModalFooter>
  </div>
</template>
