<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
import z from 'zod'

import { notifySubmitted, rowsOf } from '@/components/aapm/feedback/submit-preview'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { FieldDescription, FieldError } from '@/components/ui/field'
import { FormItem } from '@/components/ui/form'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'

const schema = z.object({
  type: z.enum(['all', 'mentions', 'none']),
  communication_emails: z.boolean(),
  marketing_emails: z.boolean(),
  social_emails: z.boolean(),
  security_emails: z.boolean(),
  mobile: z.boolean(),
})

const defaultValues: z.infer<typeof schema> = {
  communication_emails: false,
  marketing_emails: false,
  social_emails: true,
  security_emails: true,
  type: 'all',
  mobile: false,
}

const form = useForm({
  defaultValues,
  validators: {
    onSubmit: schema,
  },
  onSubmit: ({ value }) => {
    notifySubmitted(rowsOf(value, { type: 'Jenis notifikasi', mobile: 'Notifikasi ponsel' }))
  },
})
</script>

<template>
  <div>
    <h3 class="text-lg font-medium">
      Notifikasi
    </h3>
    <p class="text-sm text-muted-foreground">
      Atur cara Anda menerima notifikasi.
    </p>
  </div>
  <Separator class="my-4" />
  <form class="space-y-8" @submit.prevent="form.handleSubmit">
    <form.Field name="type">
      <template #default="{ field, state }">
        <FormItem class="space-y-3">
          <Label>Beri tahu saya tentang...</Label>
          <RadioGroup
            class="flex flex-col space-y-1"
            :model-value="field.state.value"
            @update:model-value="(v: any) => field.handleChange(v)"
          >
            <FormItem class="flex items-center  space-y-0">
              <RadioGroupItem id="notify-type-all" value="all" />
              <Label for="notify-type-all" class="font-normal">
                Semua pesan baru
              </Label>
            </FormItem>
            <FormItem class="flex items-center  space-y-0">
              <RadioGroupItem id="notify-type-mentions" value="mentions" />
              <Label for="notify-type-mentions" class="font-normal">
                Pesan langsung dan sebutan
              </Label>
            </FormItem>
            <FormItem class="flex items-center  space-y-0">
              <RadioGroupItem id="notify-type-none" value="none" />
              <Label for="notify-type-none" class="font-normal">
                Tidak ada
              </Label>
            </FormItem>
          </RadioGroup>
          <FieldError :errors="state.meta.errors" />
        </FormItem>
      </template>
    </form.Field>

    <div>
      <h3 class="mb-4 text-lg font-medium">
        Notifikasi email
      </h3>
      <div class="space-y-4">
        <form.Field name="communication_emails">
          <template #default="{ field }">
            <FormItem class="flex flex-row items-center justify-between p-4 border rounded-lg">
              <div class="space-y-0.5">
                <Label for="notify-communication-emails" class="text-base">
                  Email komunikasi
                </Label>
                <p class="text-muted-foreground text-sm">
                  Terima email tentang aktivitas akun Anda.
                </p>
              </div>
              <Switch
                id="notify-communication-emails"
                :model-value="field.state.value"
                @update:model-value="field.handleChange"
              />
            </FormItem>
          </template>
        </form.Field>

        <form.Field name="marketing_emails">
          <template #default="{ field }">
            <FormItem class="flex flex-row items-center justify-between p-4 border rounded-lg">
              <div class="space-y-0.5">
                <Label for="notify-marketing-emails" class="text-base">
                  Email pemasaran
                </Label>
                <FieldDescription>
                  Terima email tentang produk dan fitur baru.
                </FieldDescription>
              </div>
              <Switch
                id="notify-marketing-emails"
                :model-value="field.state.value"
                @update:model-value="field.handleChange"
              />
            </FormItem>
          </template>
        </form.Field>

        <form.Field name="social_emails">
          <template #default="{ field }">
            <FormItem class="flex flex-row items-center justify-between p-4 border rounded-lg">
              <div class="space-y-0.5">
                <Label for="notify-social-emails" class="text-base">
                  Email sosial
                </Label>
                <FieldDescription>
                  Terima email untuk permintaan pertemanan, pengikut, dan lainnya.
                </FieldDescription>
              </div>
              <Switch
                id="notify-social-emails"
                :model-value="field.state.value"
                @update:model-value="field.handleChange"
              />
            </FormItem>
          </template>
        </form.Field>

        <form.Field name="security_emails">
          <template #default="{ field }">
            <FormItem class="flex flex-row items-center justify-between p-4 border rounded-lg">
              <div class="space-y-0.5">
                <Label for="notify-security-emails" class="text-base">
                  Email keamanan
                </Label>
                <FieldDescription>
                  Terima email tentang aktivitas dan keamanan akun Anda.
                </FieldDescription>
              </div>
              <Switch
                id="notify-security-emails"
                :model-value="field.state.value"
                @update:model-value="field.handleChange"
              />
            </FormItem>
          </template>
        </form.Field>
      </div>
    </div>

    <form.Field name="mobile">
      <template #default="{ field }">
        <FormItem class="flex flex-row items-start space-x-3 space-y-0">
          <Checkbox
            id="notify-mobile"
            :model-value="field.state.value"
            @update:model-value="(v: any) => field.handleChange(v)"
          />
          <div class="space-y-1 leading-none">
            <Label for="notify-mobile">
              Gunakan pengaturan berbeda untuk perangkat seluler saya
            </Label>
            <FieldDescription>
              Anda dapat mengelola notifikasi seluler di
              <a href="/examples/forms">
                halaman pengaturan seluler
              </a>.
            </FieldDescription>
          </div>
        </FormItem>
      </template>
    </form.Field>

    <div class="flex justify-start">
      <Button type="submit">
        Perbarui notifikasi
      </Button>
    </div>
  </form>
</template>
