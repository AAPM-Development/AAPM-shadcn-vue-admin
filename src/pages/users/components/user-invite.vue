<script setup lang="ts">
import { MailPlusIcon } from '@lucide/vue'

import { Modal, ModalClose, ModalContent, ModalDescription, ModalFooter, ModalHeader, ModalTitle, ModalTrigger, useModal } from '@/components/prop-ui/modal'
import { Button } from '@/components/ui/button'

import UserInviteForm from './user-invite-form.vue'

const { isDesktop } = useModal()
const isOpen = shallowRef(false)
</script>

<template>
  <Modal v-model:open="isOpen">
    <ModalTrigger as-child>
      <Button variant="outline">
        <MailPlusIcon />
        Undang pengguna
      </Button>
    </ModalTrigger>

    <ModalContent>
      <ModalHeader>
        <ModalTitle as-child>
          <div class="flex items-center gap-2">
            <MailPlusIcon />
            <span>Undang pengguna</span>
          </div>
        </ModalTitle>
        <ModalDescription>
          Kirim undangan lewat email untuk bergabung. Peran menentukan akses pengguna di aplikasi.
        </ModalDescription>
      </ModalHeader>

      <UserInviteForm @close="isOpen = false" />

      <ModalFooter v-if="!isDesktop" class="pt-2">
        <ModalClose as-child>
          <Button variant="outline">
            Batal
          </Button>
        </ModalClose>
      </ModalFooter>
    </ModalContent>
  </Modal>
</template>
