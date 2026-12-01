<script setup lang="ts">
import { ModalDescription, ModalHeader, ModalTitle } from '@/components/prop-ui/modal'

import type { User } from '../data/schema'

import UserForm from './user-form.vue'

const props = defineProps<{
  user?: User
}>()
const emit = defineEmits<{
  close: []
}>()

const user = computed(() => props.user)
const title = computed(() => user.value?.id ? `Ubah pengguna` : 'Pengguna baru')
const description = computed(() => user.value?.id ? `Ubah pengguna ${user.value.username}` : 'Buat pengguna baru')
</script>

<template>
  <div>
    <ModalHeader>
      <ModalTitle>
        {{ title }}
      </ModalTitle>
      <ModalDescription>
        {{ description }}
      </ModalDescription>
    </ModalHeader>

    <UserForm :user="user" @close="emit('close')" />
  </div>
</template>
