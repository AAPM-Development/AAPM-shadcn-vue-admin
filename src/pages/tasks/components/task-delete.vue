<script setup lang="ts">
import { notify } from '@/components/aapm/feedback/notify'
import { ModalClose, ModalDescription, ModalFooter, ModalHeader, ModalTitle } from '@/components/prop-ui/modal'
import { Button } from '@/components/ui/button'

import type { Task } from '../data/schema'

const props = defineProps<{
  task: Task
}>()

function handleRemove() {
  notify.success('Tugas dihapus', { description: props.task.title })
}
</script>

<template>
  <div>
    <ModalHeader>
      <ModalTitle>
        Delete this task: {{ task.id }} ?
      </ModalTitle>
      <ModalDescription>
        You are about to delete a task with the ID {{ task.id }}. This action cannot be undone.
      </ModalDescription>
    </ModalHeader>

    <ModalFooter>
      <ModalClose as-child>
        <Button variant="outline">
          Cancel
        </Button>
      </ModalClose>

      <ModalClose as-child>
        <Button variant="destructive" @click="handleRemove">
          Delete
        </Button>
      </ModalClose>
    </ModalFooter>
  </div>
</template>
