<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'

import { labelOf, notifySubmitted, rowsOf } from '@/components/aapm/feedback/submit-preview'
import { useBlockedFeedback } from '@/components/aapm/motion/use-blocked-feedback'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import { FormItem } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

import type { User } from '../data/schema'
import type { UserValidator } from '../validators/user.validator'

import { callTypes, userTypes } from '../data/data'
import { userRoles, userStatus } from '../data/schema'
import { userValidator } from '../validators/user.validator'

const props = defineProps<{
  user?: User
}>()

const emits = defineEmits<{
  close: []
}>()

function getInitialValues(user?: User): UserValidator {
  return {
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    username: user?.username || '',
    email: user?.email || '',
    phoneNumber: user?.phoneNumber || '',
    status: user?.status || 'active',
    role: user?.role || 'cashier',
  }
}

const USER_LABELS = {
  firstName: 'Nama depan',
  lastName: 'Nama belakang',
  username: 'Nama pengguna',
  email: 'Alamat email',
  phoneNumber: 'Nomor telepon',
  status: 'Status',
  role: 'Peran',
}

const blockedRoot = useTemplateRef<HTMLElement>('blockedRoot')
const { submitWith } = useBlockedFeedback(blockedRoot)

const form = useForm({
  defaultValues: getInitialValues(props.user),
  validators: {
    onSubmit: userValidator,
    onBlur: userValidator,
  },
  onSubmit: ({ value }) => {
    notifySubmitted(
      rowsOf({ ...value, status: labelOf(callTypes, value.status), role: labelOf(userTypes, value.role) }, USER_LABELS),
      props.user?.id,
    )

    emits('close')
  },
})
const submit = submitWith(form)

watch(() => props.user, (user) => {
  form.reset(getInitialValues(user), { keepDefaultValues: true })
})
</script>

<template>
  <!-- Fields scroll in the body; the submit button stays pinned under them. px-1/py-1 leave room for the 3px focus ring (#287) -->
  <form
    ref="blockedRoot"
    class="mt-4 flex flex-col gap-6"
    autocomplete="off"
    @submit.prevent="submit"
  >
    <div class="-mx-1 grid max-h-[min(460px,60dvh)] gap-5 overflow-y-auto px-1 py-1">
      <div class="grid gap-5 sm:grid-cols-2">
        <form.Field name="firstName">
          <template #default="{ field, state }">
            <FormItem>
              <Label for="user-first-name" :data-error="!!state.meta.errors?.length" class="data-[error=true]:text-destructive">
                Nama depan
              </Label>
              <Input
                id="user-first-name"
                type="text"
                :model-value="field.state.value"
                @input="field.handleChange($event.target.value)"
                @blur="field.handleBlur"
              />
              <FieldError :errors="state.meta.errors" />
            </FormItem>
          </template>
        </form.Field>
        <form.Field name="lastName">
          <template #default="{ field, state }">
            <FormItem>
              <Label for="user-last-name" :data-error="!!state.meta.errors?.length" class="data-[error=true]:text-destructive">
                Nama belakang
              </Label>
              <Input
                id="user-last-name"
                type="text"
                :model-value="field.state.value"
                @input="field.handleChange($event.target.value)"
                @blur="field.handleBlur"
              />
              <FieldError :errors="state.meta.errors" />
            </FormItem>
          </template>
        </form.Field>
      </div>
      <form.Field name="username">
        <template #default="{ field, state }">
          <FormItem>
            <Label for="user-username" :data-error="!!state.meta.errors?.length" class="data-[error=true]:text-destructive">
              Nama pengguna
            </Label>
            <Input
              id="user-username"
              type="text"
              :model-value="field.state.value"
              @input="field.handleChange($event.target.value)"
              @blur="field.handleBlur"
            />
            <FieldError :errors="state.meta.errors" />
          </FormItem>
        </template>
      </form.Field>
      <form.Field name="email">
        <template #default="{ field, state }">
          <FormItem>
            <Label for="user-email" :data-error="!!state.meta.errors?.length" class="data-[error=true]:text-destructive">
              Alamat email
            </Label>
            <Input
              id="user-email"
              type="text"
              :model-value="field.state.value"
              @input="field.handleChange($event.target.value)"
              @blur="field.handleBlur"
            />
            <FieldError :errors="state.meta.errors" />
          </FormItem>
        </template>
      </form.Field>
      <form.Field name="phoneNumber">
        <template #default="{ field, state }">
          <FormItem>
            <Label for="user-phone-number" :data-error="!!state.meta.errors?.length" class="data-[error=true]:text-destructive">
              Nomor telepon
            </Label>
            <Input
              id="user-phone-number"
              type="text"
              :model-value="field.state.value"
              @input="field.handleChange($event.target.value)"
              @blur="field.handleBlur"
            />
            <FieldError :errors="state.meta.errors" />
          </FormItem>
        </template>
      </form.Field>
      <div class="grid gap-5 sm:grid-cols-2">
        <form.Field name="status">
          <template #default="{ field, state }">
            <FormItem>
              <Label for="user-status" :data-error="!!state.meta.errors?.length" class="data-[error=true]:text-destructive">
                Status
              </Label>
              <Select
                :model-value="field.state.value"
                @update:model-value="(v: any) => {
                  field.handleChange(v)
                  field.handleBlur()
                }"
              >
                <SelectTrigger id="user-status" class="w-full">
                  <SelectValue placeholder="Pilih status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem v-for="st in userStatus" :key="st" :value="st">
                      {{ labelOf(callTypes, st) }}
                    </SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
              <FieldError :errors="state.meta.errors" />
            </FormItem>
          </template>
        </form.Field>
        <form.Field name="role">
          <template #default="{ field, state }">
            <FormItem>
              <Label for="user-role" :data-error="!!state.meta.errors?.length" class="data-[error=true]:text-destructive">
                Peran
              </Label>
              <Select
                :model-value="field.state.value"
                @update:model-value="(v: any) => {
                  field.handleChange(v)
                  field.handleBlur()
                }"
              >
                <SelectTrigger id="user-role" class="w-full">
                  <SelectValue placeholder="Pilih peran" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem v-for="role in userRoles" :key="role" :value="role">
                      {{ labelOf(userTypes, role) }}
                    </SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
              <FieldError :errors="state.meta.errors" />
            </FormItem>
          </template>
        </form.Field>
      </div>
    </div>

    <Button type="submit" class="w-full">
      {{ user ? 'Simpan perubahan' : 'Simpan' }}
    </Button>
  </form>
</template>
