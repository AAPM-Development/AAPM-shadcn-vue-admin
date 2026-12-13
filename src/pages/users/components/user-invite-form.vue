<script setup lang="ts">
import { SendIcon } from '@lucide/vue'
import { useForm } from '@tanstack/vue-form'

import { labelOf, notifySubmitted, rowsOf } from '@/components/aapm/feedback/submit-preview'
import { useBlockedFeedback } from '@/components/aapm/motion/use-blocked-feedback'
import Button from '@/components/ui/button/Button.vue'
import { FieldError } from '@/components/ui/field'
import { FormItem } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

import type { UserInviteValidator } from '../validators/user-invite.validator'

import { userTypes } from '../data/data'
import { userRoles } from '../data/schema'
import { userInviteValidator } from '../validators/user-invite.validator'

const emits = defineEmits<{
  close: []
}>()

const defaultValues: UserInviteValidator = {
  email: '',
  role: 'cashier',
  description: '',
}

const blockedRoot = useTemplateRef<HTMLElement>('blockedRoot')
const { submitWith } = useBlockedFeedback(blockedRoot)

const INVITE_LABELS = {
  email: 'Alamat email',
  role: 'Peran',
  description: 'Catatan',
}

const form = useForm({
  defaultValues,
  validators: {
    onSubmit: userInviteValidator,
    onBlur: userInviteValidator,
  },
  onSubmit: ({ value }) => {
    notifySubmitted(rowsOf({ ...value, role: labelOf(userTypes, value.role) }, INVITE_LABELS))

    form.reset()
    emits('close')
  },
})
const submit = submitWith(form)
</script>

<template>
  <form ref="blockedRoot" class="space-y-8" @submit.prevent="submit">
    <form.Field name="email">
      <template #default="{ field, state }">
        <FormItem>
          <Label for="invite-email" :data-error="!!state.meta.errors?.length" class="data-[error=true]:text-destructive">
            Email address
          </Label>
          <Input
            id="invite-email"
            type="text"
            :model-value="field.state.value"
            @input="field.handleChange($event.target.value)"
            @blur="field.handleBlur"
          />
          <FieldError :errors="state.meta.errors" />
        </FormItem>
      </template>
    </form.Field>

    <form.Field name="role">
      <template #default="{ field, state }">
        <FormItem>
          <Label for="invite-role" :data-error="!!state.meta.errors?.length" class="data-[error=true]:text-destructive">
            Role
            <span class="text-destructive"> *</span>
          </Label>
          <Select
            :model-value="field.state.value"
            @update:model-value="(v: any) => {
              field.handleChange(v)
              field.handleBlur()
            }"
          >
            <SelectTrigger id="invite-role" class="w-full">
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

    <form.Field name="description">
      <template #default="{ field, state }">
        <FormItem>
          <Label for="invite-description" :data-error="!!state.meta.errors?.length" class="data-[error=true]:text-destructive">
            Description(Optional)
          </Label>
          <Textarea
            id="invite-description"
            :model-value="field.state.value"
            @input="field.handleChange($event.target.value)"
            @blur="field.handleBlur"
          />
          <FieldError :errors="state.meta.errors" />
        </FormItem>
      </template>
    </form.Field>

    <Button type="submit" class="w-full">
      Invite
      <SendIcon />
    </Button>
  </form>
</template>
