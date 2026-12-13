<script setup lang="ts">
import { DownloadIcon } from '@lucide/vue'

import { notifySubmitted, rowsOf } from '@/components/aapm/feedback/submit-preview'
import { Modal, ModalContent, ModalDescription, ModalFooter, ModalHeader, ModalTitle, ModalTrigger } from '@/components/prop-ui/modal'
import { Button } from '@/components/ui/button'
import { Input as FileInput } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const isOpen = shallowRef(false)
const file = shallowRef()
const error = shallowRef()

watch(file, () => {
  error.value = null
})
watch(isOpen, () => {
  file.value = null
})

function onSubmit() {
  error.value = null

  if (!file.value) {
    error.value = 'File wajib diisi'
    return
  }

  notifySubmitted(rowsOf({ file: file.value?.name }, { file: 'Nama file' }))
  isOpen.value = false
}
</script>

<template>
  <Modal v-model:open="isOpen">
    <ModalTrigger as-child>
      <Button variant="outline">
        Impor
        <DownloadIcon />
      </Button>
    </ModalTrigger>

    <ModalContent>
      <ModalHeader>
        <ModalTitle>
          Impor tugas
        </ModalTitle>
        <ModalDescription>
          Impor tugas sekaligus dari file CSV.
        </ModalDescription>
      </ModalHeader>

      <div class="grid w-full max-w-sm items-center gap-1.5">
        <Label>File</Label>
        <FileInput id="file" v-model="file" type="file" />
        <span v-if="error" class="text-destructive">{{ error }}</span>
      </div>

      <ModalFooter>
        <Button variant="secondary" @click="isOpen = false">
          Batal
        </Button>
        <Button @click="onSubmit">
          Impor
        </Button>
      </ModalFooter>
    </ModalContent>
  </Modal>
</template>
