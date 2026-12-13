<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'

import { notifySubmitted, rowsOf } from '@/components/aapm/feedback/submit-preview'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { FieldDescription, FieldError } from '@/components/ui/field'
import { FormItem } from '@/components/ui/form'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'

const items = [
  {
    id: 'recents',
    label: 'Terbaru',
  },
  {
    id: 'home',
    label: 'Beranda',
  },
  {
    id: 'applications',
    label: 'Aplikasi',
  },
  {
    id: 'desktop',
    label: 'Desktop',
  },
  {
    id: 'downloads',
    label: 'Unduhan',
  },
  {
    id: 'documents',
    label: 'Dokumen',
  },
] as const

const form = useForm({
  defaultValues: {
    items: ['recents', 'home'] as string[],
  },
  onSubmit: ({ value }) => {
    notifySubmitted(rowsOf(value, { items: 'Item tampilan' }))
  },
})
</script>

<template>
  <div>
    <h3 class="text-lg font-medium">
      Layar
    </h3>
    <p class="text-sm text-muted-foreground">
      Atur item yang tampil di aplikasi.
    </p>
  </div>
  <Separator class="my-4" />
  <form @submit.prevent="form.handleSubmit">
    <form.Field name="items">
      <template #default="{ field, state }">
        <FormItem>
          <div class="mb-4">
            <Label class="text-base">
              Sidebar
            </Label>
            <FieldDescription>
              Pilih item yang ingin ditampilkan di sidebar.
            </FieldDescription>
          </div>

          <div v-for="item in items" :key="item.id">
            <FormItem class="flex flex-row items-start space-x-3 space-y-0">
              <Checkbox
                :id="`display-item-${item.id}`"
                :model-value="(field.state.value as string[]).includes(item.id)"
                @update:model-value="(checked: boolean | 'indeterminate') => {
                  const current = [...field.state.value as string[]]
                  field.handleChange(checked ? [...current, item.id] : current.filter(id => id !== item.id))
                }"
              />
              <Label :for="`display-item-${item.id}`" class="font-normal">
                {{ item.label }}
              </Label>
            </FormItem>
          </div>
          <FieldError :errors="state.meta.errors" />
        </FormItem>
      </template>
    </form.Field>

    <div class="flex justify-start mt-4">
      <Button type="submit">
        Perbarui layar
      </Button>
    </div>
  </form>
</template>
