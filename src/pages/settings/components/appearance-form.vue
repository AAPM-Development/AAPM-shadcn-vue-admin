<script setup lang="ts">
import WaitRing from '@/components/aapm/kit/WaitRing.vue'
import DensityControl from '@/components/aapm/shell/DensityControl.vue'
import { Button } from '@/components/ui/button'
import { FieldDescription, FieldError } from '@/components/ui/field'
import { FormItem } from '@/components/ui/form'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'

import { appearanceValidator } from '../validators/appearance.validator'

const KEY = 'appearance_config'
const DESCRIPTION = 'Sesuaikan tampilan aplikasi. Tema menyesuaikan siang dan malam secara otomatis.'
const DEFAULT_APPEARANCE_CONFIG_VALUE = {
  theme: 'light',
  font: 'inter',
} as const

const { isGetting, isPending, form } = useSystemConfig({
  key: KEY,
  description: DESCRIPTION,
  defaultValue: DEFAULT_APPEARANCE_CONFIG_VALUE,
  schema: appearanceValidator,
})
</script>

<template>
  <div>
    <h3 class="text-lg font-medium">
      Tampilan
    </h3>
    <p class="text-sm text-muted-foreground">
      Sesuaikan tampilan aplikasi. Tema menyesuaikan siang dan malam secara otomatis.
    </p>
  </div>
  <Separator class="my-4" />

  <!-- A browser preference, not a server config: it applies at once and is saved in this browser. -->
  <section data-slot="density-section" aria-labelledby="density-heading" class="mb-8 grid gap-3">
    <div>
      <h3 id="density-heading" class="text-lg font-medium">
        Kepadatan tampilan
      </h3>
      <p class="text-sm text-muted-foreground">
        Berlaku di seluruh aplikasi dan disimpan di peramban ini.
      </p>
    </div>
    <DensityControl class="justify-self-start" />
  </section>

  <div v-if="isGetting">
    <Button variant="secondary" disabled size="sm">
      <WaitRing kind="pure" class="size-4.5" />
      Mohon tunggu
    </Button>
  </div>

  <form v-if="!isGetting" class="space-y-8" @submit.prevent="form.handleSubmit">
    <form.Field name="font">
      <template #default="{ field, state }">
        <FormItem>
          <Label for="appearance-font" :data-error="!!state.meta.errors?.length" class="data-[error=true]:text-destructive">
            Font
          </Label>
          <Select
            :model-value="field.state.value"
            @update:model-value="$event => {
              field.handleChange($event as typeof DEFAULT_APPEARANCE_CONFIG_VALUE.font),
              field.handleBlur()
            }"
          >
            <SelectTrigger id="appearance-font">
              <SelectValue placeholder="Pilih font" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="inter">
                  Inter
                </SelectItem>
                <SelectItem value="manrope">
                  Manrope
                </SelectItem>
                <SelectItem value="system">
                  Sistem
                </SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldDescription>
            Pilih font yang ingin digunakan di dasbor.
          </FieldDescription>
          <FieldError :errors="state.meta.errors" />
        </FormItem>
      </template>
    </form.Field>

    <form.Field name="theme">
      <template #default="{ field, state }">
        <FormItem class="space-y-1">
          <Label :data-error="!!state.meta.errors?.length" class="data-[error=true]:text-destructive">
            Tema
          </Label>
          <FieldDescription>
            Pilih tema untuk dasbor.
          </FieldDescription>
          <FieldError :errors="state.meta.errors" />

          <RadioGroup
            class="grid max-w-md grid-cols-2 gap-4 pt-2 sm:gap-8"
            :model-value="field.state.value"
            @update:model-value="($event) => {
              field.handleChange($event as typeof DEFAULT_APPEARANCE_CONFIG_VALUE.theme),
              field.handleBlur()
            }"
          >
            <FormItem>
              <Label class="[&:has([data-state=checked])>div]:border-primary [&:has(:focus-visible)>div]:ring-[3px] [&:has(:focus-visible)>div]:ring-ring flex flex-col items-stretch">
                <RadioGroupItem value="light" class="sr-only" />
                <div class="items-center p-1 border-2 rounded-md border-muted hover:border-accent">
                  <div class="space-y-2 rounded-sm bg-[#ecedef] p-2">
                    <div class="p-2 space-y-2 bg-white rounded-md shadow-xs">
                      <div class="h-2 w-3/5 rounded-lg bg-[#ecedef]" />
                      <div class="h-2 w-4/5 rounded-lg bg-[#ecedef]" />
                    </div>
                    <div class="flex items-center p-2 space-x-2 bg-white rounded-md shadow-xs">
                      <div class="h-4 w-4 rounded-full bg-[#ecedef]" />
                      <div class="h-2 w-4/5 rounded-lg bg-[#ecedef]" />
                    </div>
                    <div class="flex items-center p-2 space-x-2 bg-white rounded-md shadow-xs">
                      <div class="h-4 w-4 rounded-full bg-[#ecedef]" />
                      <div class="h-2 w-4/5 rounded-lg bg-[#ecedef]" />
                    </div>
                  </div>
                </div>
                <span class="block w-full p-2 font-normal text-center">
                  Terang
                </span>
              </Label>
            </FormItem>
            <FormItem>
              <Label class="[&:has([data-state=checked])>div]:border-primary [&:has(:focus-visible)>div]:ring-[3px] [&:has(:focus-visible)>div]:ring-ring flex flex-col items-stretch">
                <RadioGroupItem value="dark" class="sr-only" />
                <div class="items-center p-2 space-y-2 border-2 rounded-md border-muted bg-popover hover:bg-accent hover:text-accent-foreground">
                  <div class="p-2 space-y-2 rounded-md shadow-xs bg-neutral-950">
                    <div class="h-2 w-3/5 rounded-lg bg-neutral-500" />
                    <div class="h-2 w-4/5 rounded-lg bg-neutral-500" />
                  </div>
                  <div class="flex items-center p-2 space-x-2 rounded-md shadow-xs bg-neutral-800">
                    <div class="size-4 rounded-full bg-neutral-500" />
                    <div class="h-2 w-4/5 rounded-lg bg-neutral-500" />
                  </div>
                  <div class="flex items-center p-2 space-x-2 rounded-md shadow-xs bg-neutral-800">
                    <div class="size-4 rounded-full bg-neutral-500" />
                    <div class="h-2 w-4/5 rounded-lg bg-neutral-500" />
                  </div>
                </div>
                <span class="block w-full p-2 font-normal text-center">
                  Gelap
                </span>
              </Label>
            </FormItem>
          </RadioGroup>
        </FormItem>
      </template>
    </form.Field>

    <div class="flex justify-start">
      <Button type="submit" :disabled="isPending" :aria-busy="isPending">
        <WaitRing v-if="isPending" kind="pure" class="size-4.5" />
        Simpan preferensi
      </Button>
    </div>
  </form>
</template>
