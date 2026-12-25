<script setup lang="ts">
import { XIcon } from '@lucide/vue'
import { useForm } from '@tanstack/vue-form'

import { notifySubmitted, rowsOf } from '@/components/aapm/feedback/submit-preview'
import { Button } from '@/components/ui/button'
import { FieldDescription, FieldError } from '@/components/ui/field'
import { FormItem } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

import type { ProfileValidator } from '../validators/profile.validator'

import { profileValidator } from '../validators/profile.validator'

const verifiedEmails = ['tes.pengguna@example.com', 'admin@example.org', 'dukungan@example.net']

const defaultValues: ProfileValidator = {
  username: '',
  email: '',
  bio: 'Mengelola operasional kandang dan gudang.',
  urls: [
    { value: 'https://example.com' },
    { value: 'https://example.org/profil' },
  ],
}

const form = useForm({
  defaultValues,
  validators: {
    onSubmit: profileValidator,
    onBlur: profileValidator,
  },
  onSubmit: ({ value }) => {
    notifySubmitted(rowsOf(value, { username: 'Nama pengguna', email: 'Alamat email', bio: 'Bio', urls: 'Tautan' }))
  },
})
function isInvalid(field: any) {
  return field.state.meta.isTouched && !field.state.meta.isValid
}
</script>

<template>
  <div>
    <h3 class="text-lg font-medium">
      Profil
    </h3>
    <p class="text-sm text-muted-foreground">
      Begini tampilan profil Anda untuk pengguna lain.
    </p>
  </div>
  <Separator orientation="horizontal" class="my-4" />
  <form class="space-y-8" @submit.prevent="form.handleSubmit">
    <form.Field name="username">
      <template #default="{ field, state }">
        <FormItem>
          <Label for="profile-username" :data-error="!!state.meta.errors?.length" class="data-[error=true]:text-destructive">
            Nama pengguna
          </Label>
          <Input
            id="profile-username"
            type="text"
            placeholder="contoh.pengguna"
            :model-value="field.state.value"
            @input="field.handleChange($event.target.value)"
            @blur="field.handleBlur"
          />
          <FieldDescription>
            Ini nama tampilan publik Anda. Bisa nama asli atau nama samaran. Nama pengguna hanya bisa diubah sekali setiap 30 hari.
          </FieldDescription>
          <FieldError :errors="state.meta.errors" />
        </FormItem>
      </template>
    </form.Field>

    <form.Field name="email">
      <template #default="{ field, state }">
        <FormItem :data-invalid="isInvalid(field)">
          <Label for="profile-email" :data-error="!!state.meta.errors?.length" class="data-[error=true]:text-destructive">
            Email
          </Label>

          <Select
            :name="field.name"
            :model-value="field.state.value"
            @update:model-value="($event) => {
              field.handleChange($event as string),
              field.handleBlur()
            }"
          >
            <SelectTrigger id="profile-email" :aria-invalid="isInvalid(field)">
              <SelectValue placeholder="Pilih email" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem v-for="email in verifiedEmails" :key="email" :value="email">
                  {{ email }}
                </SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldDescription>
            Kelola alamat email terverifikasi di pengaturan email Anda.
          </FieldDescription>
          <FieldError :data-invalid="isInvalid(field)" :errors="state.meta.errors" />
        </FormItem>
      </template>
    </form.Field>

    <form.Field name="bio">
      <template #default="{ field, state }">
        <FormItem>
          <Label for="profile-bio" :data-error="!!state.meta.errors?.length" class="data-[error=true]:text-destructive">
            Bio
          </Label>
          <Textarea
            id="profile-bio"
            placeholder="Ceritakan sedikit tentang diri Anda"
            :model-value="field.state.value"
            @input="field.handleChange($event.target.value)"
            @blur="field.handleBlur"
          />
          <FieldDescription>
            Anda dapat menyebut <span>@pengguna</span> atau organisasi lain untuk menautkan ke mereka.
          </FieldDescription>
          <FieldError :errors="state.meta.errors" />
        </FormItem>
      </template>
    </form.Field>

    <div>
      <form.Field name="urls" mode="array">
        <template #default="{ field }">
          <div v-for="(_, index) in field.state.value" :key="`urls-${index}`" class="mb-2">
            <form.Field :name="`urls[${index}].value`">
              <template #default="{ field: subField, state: subState }">
                <FormItem>
                  <Label
                    :for="`profile-url-${index}`"
                    :class="cn(index !== 0 && 'sr-only')"
                    :data-error="!!subState.meta.errors?.length"
                    class="data-[error=true]:text-destructive"
                  >
                    Tautan
                  </Label>
                  <p :class="cn(index !== 0 && 'sr-only')" class="text-muted-foreground text-sm">
                    Tambahkan tautan ke situs, blog, atau profil media sosial Anda.
                  </p>
                  <div class="relative flex items-center">
                    <Input
                      :id="`profile-url-${index}`"
                      type="url"
                      :model-value="subField.state.value"
                      @input="subField.handleChange($event.target.value)"
                      @blur="subField.handleBlur"
                    />
                    <button type="button" aria-label="Hapus URL" class="absolute py-2 pe-3 end-0 text-muted-foreground" @click="field.removeValue(index)">
                      <XIcon class="w-3" />
                    </button>
                  </div>
                  <FieldError :errors="subState.meta.errors" />
                </FormItem>
              </template>
            </form.Field>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            class="w-20 mt-2 text-xs"
            @click="field.pushValue({ value: '' })"
          >
            Tambah URL
          </Button>
        </template>
      </form.Field>
    </div>

    <div class="flex justify-start gap-2">
      <Button type="submit">
        Perbarui profil
      </Button>

      <Button
        type="button"
        variant="outline"
        @click="form.reset()"
      >
        Atur ulang
      </Button>
    </div>
  </form>
</template>
