<script setup lang="ts">
import { CalendarDate, DateFormatter, getLocalTimeZone, today } from '@internationalized/date'
import { CalendarDaysIcon, CheckIcon, ChevronsUpDownIcon } from '@lucide/vue'
import { useForm } from '@tanstack/vue-form'
import { toDate } from 'reka-ui/date'

import { notifySubmitted, rowsOf } from '@/components/aapm/feedback/submit-preview'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { FieldDescription, FieldError } from '@/components/ui/field'
import { FormItem } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

import type { AccountValidator } from '../validators/account.validator'

import { accountValidator } from '../validators/account.validator'

const open = shallowRef(false)
const dateValue = shallowRef()
const placeholder = shallowRef()

/** System languages, in the same order as the header switcher: Indonesian (default), then English. */
const languages = [
  { label: 'Bahasa Indonesia', value: 'id' },
  { label: 'English', value: 'en' },
] as const

const df = new DateFormatter('en-US', {
  dateStyle: 'long',
})

const defaultValues: AccountValidator = {
  name: '',
  dob: undefined as string | undefined,
  language: '',
}

const form = useForm({
  defaultValues,
  validators: {
    onSubmit: accountValidator,
    onBlur: accountValidator,
  },
  onSubmit: ({ value }) => {
    notifySubmitted(rowsOf(value, { name: 'Nama', dob: 'Tanggal lahir', language: 'Bahasa' }))
  },
})
</script>

<template>
  <div>
    <h3 class="text-lg font-medium">
      Akun
    </h3>
    <p class="text-sm text-muted-foreground">
      Perbarui pengaturan akun Anda. Atur bahasa dan zona waktu pilihan Anda.
    </p>
  </div>
  <Separator class="my-4" />
  <form class="space-y-8" @submit.prevent="form.handleSubmit">
    <form.Field name="name">
      <template #default="{ field, state }">
        <FormItem>
          <Label for="account-name" :data-error="!!state.meta.errors?.length" class="data-[error=true]:text-destructive">
            Nama
          </Label>
          <Input
            id="account-name"
            type="text"
            placeholder="Nama lengkap Anda"
            :model-value="field.state.value"
            @input="field.handleChange($event.target.value)"
            @blur="field.handleBlur"
          />
          <FieldDescription>
            Nama ini akan tampil di profil dan email Anda.
          </FieldDescription>
          <FieldError :errors="state.meta.errors" />
        </FormItem>
      </template>
    </form.Field>

    <form.Field name="dob">
      <template #default="{ field, state }">
        <FormItem class="flex flex-col">
          <Label for="account-dob" :data-error="!!state.meta.errors?.length" class="data-[error=true]:text-destructive">
            Tanggal lahir
          </Label>
          <Popover>
            <PopoverTrigger as-child>
              <Button
                id="account-dob"
                variant="outline" :class="cn(
                  'w-[240px] justify-start text-left font-normal',
                  !field.state.value && 'text-muted-foreground',
                )"
              >
                <CalendarDaysIcon class="size-4 opacity-50" />
                <span>{{ field.state.value ? df.format(toDate(dateValue, getLocalTimeZone())) : 'Pilih tanggal' }}</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent>
              <Calendar
                v-model:placeholder="placeholder"
                v-model="dateValue"
                calendar-label="Tanggal lahir"
                initial-focus
                :min-value="new CalendarDate(1900, 1, 1)"
                :max-value="today(getLocalTimeZone())"
                @update:model-value="(v) => {
                  if (v) {
                    dateValue = v
                    form.setFieldValue('dob', toDate(v).toISOString())
                  }
                  else {
                    dateValue = undefined
                    form.setFieldValue('dob', undefined)
                  }
                  field.handleBlur()
                }"
              />
            </PopoverContent>
          </Popover>
          <FieldDescription>
            Tanggal lahir Anda dipakai untuk menghitung usia.
          </FieldDescription>
          <FieldError :errors="state.meta.errors" />
        </FormItem>
      </template>
    </form.Field>

    <form.Field name="language">
      <template #default="{ field, state }">
        <FormItem class="flex flex-col">
          <Label for="account-language" :data-error="!!state.meta.errors?.length" class="data-[error=true]:text-destructive">
            Bahasa
          </Label>

          <Popover v-model:open="open">
            <PopoverTrigger as-child>
              <Button
                id="account-language"
                variant="outline" role="combobox" :aria-expanded="open" :class="cn(
                  'w-[200px] justify-between',
                  !field.state.value && 'text-muted-foreground',
                )"
              >
                {{ field.state.value ? languages.find(
                  (language) => language.value === field.state.value,
                )?.label : 'Pilih bahasa...' }}

                <ChevronsUpDownIcon class="size-4 ml-2 opacity-50 shrink-0" />
              </Button>
            </PopoverTrigger>
            <PopoverContent class="w-[200px] p-0">
              <Command>
                <CommandInput placeholder="Cari bahasa..." />
                <CommandEmpty>Bahasa tidak ditemukan.</CommandEmpty>
                <CommandList aria-label="Bahasa">
                  <CommandGroup>
                    <CommandItem
                      v-for="language in languages" :key="language.value" :value="language.label"
                      @select="() => {
                        form.setFieldValue('language', language.value)
                        open = false
                        field.handleBlur()
                      }"
                    >
                      <CheckIcon
                        :class="cn(
                          'mr-2 h-4 w-4',
                          field.state.value === language.value ? 'opacity-100' : 'opacity-0',
                        )"
                      />
                      {{ language.label }}
                    </CommandItem>
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>

          <FieldDescription>
            Bahasa ini dipakai di dasbor.
          </FieldDescription>
          <FieldError :errors="state.meta.errors" />
        </FormItem>
      </template>
    </form.Field>

    <div class="flex justify-start">
      <Button type="submit">
        Perbarui akun
      </Button>
    </div>
  </form>
</template>
